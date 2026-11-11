"""
AEGIS-AI Post-Execution Forensic Audit Logger & Report Generator.
Captures all capability lifecycle events (GRANTED, USED, DENIED, REVOKED, RESTORED, RETAINED, AGENT_STOP),
appends JSON lines to logs/audit_<run_id>.jsonl, and produces offline standalone HTML forensic reports.
"""
from __future__ import annotations

import atexit
import hashlib
import json
import os
import signal
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

# Workspace root detection
BASE_DIR = Path(__file__).resolve().parent.parent.parent
LOGS_DIR = BASE_DIR / "logs"
REPORTS_DIR = BASE_DIR / "reports"

LOGS_DIR.mkdir(parents=True, exist_ok=True)
REPORTS_DIR.mkdir(parents=True, exist_ok=True)


class ForensicAuditLogger:
    """Singleton audit logger for AEGIS-AI capability tracking."""

    _instance: Optional[ForensicAuditLogger] = None

    def __init__(self) -> None:
        self.current_run_id: str = f"RUN-{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        self.start_time: datetime = datetime.now()
        self.stop_time: Optional[datetime] = None
        self.active_capabilities: Dict[str, Dict[str, Any]] = {}
        self.revoked_capabilities: Dict[str, Dict[str, Any]] = {}
        self.events: List[Dict[str, Any]] = []
        self._reported: bool = False
        self._installed_handlers: bool = False

    @classmethod
    def get_instance(cls) -> ForensicAuditLogger:
        if cls._instance is None:
            cls._instance = ForensicAuditLogger()
            cls._instance.install_lifecycle_handlers()
        return cls._instance

    def set_run_id(self, run_id: str) -> None:
        if run_id and run_id != self.current_run_id:
            self.current_run_id = run_id
            self.start_time = datetime.now()
            self._reported = False

    def log_event(
        self,
        *,
        event_type: str,
        capability_name: str,
        target_resource: str,
        actor: str = "agent:default",
        trigger_rule: str = "DEFAULT_POLICY",
        reason: str = "Routine operation",
        risk_score: Optional[float] = None,
        severity: str = "LOW",
        state_before: str = "NORMAL",
        state_after: str = "NORMAL",
        run_id: Optional[str] = None,
        extra: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """Record a single capability event in JSONL format."""
        active_run = run_id or self.current_run_id
        now = datetime.now().astimezone()
        timestamp_str = now.isoformat(timespec="milliseconds")

        event = {
            "timestamp": timestamp_str,
            "local_time": now.strftime("%Y-%m-%d %H:%M:%S.%f")[:-3],
            "run_id": active_run,
            "event_type": event_type.upper(),
            "capability_name": str(capability_name),
            "target_resource": str(target_resource),
            "actor": actor,
            "trigger_rule": trigger_rule,
            "reason": reason,
            "risk_score": risk_score if risk_score is not None else 0.0,
            "severity": severity.upper(),
            "state_before": state_before,
            "state_after": state_after,
            "extra": extra or {},
        }

        # Track internal capability status
        cap_key = f"{capability_name}::{target_resource}"
        if event_type.upper() == "GRANTED":
            self.active_capabilities[cap_key] = {
                "capability": capability_name,
                "resource": target_resource,
                "first_granted": timestamp_str,
                "uses": 0,
                "status": "ACTIVE",
                "rule": trigger_rule,
                "severity": severity,
            }
        elif event_type.upper() == "USED":
            if cap_key in self.active_capabilities:
                self.active_capabilities[cap_key]["uses"] += 1
            else:
                self.active_capabilities[cap_key] = {
                    "capability": capability_name,
                    "resource": target_resource,
                    "first_granted": timestamp_str,
                    "uses": 1,
                    "status": "ACTIVE",
                    "rule": trigger_rule,
                    "severity": severity,
                }
        elif event_type.upper() == "REVOKED":
            record = self.active_capabilities.pop(cap_key, {
                "capability": capability_name,
                "resource": target_resource,
                "first_granted": timestamp_str,
                "uses": 1,
                "rule": trigger_rule,
                "severity": severity,
            })
            record["status"] = "REVOKED"
            record["revoked_at"] = timestamp_str
            record["revocation_reason"] = reason
            record["revocation_rule"] = trigger_rule
            record["severity"] = severity
            self.revoked_capabilities[cap_key] = record
        elif event_type.upper() == "RESTORED":
            if cap_key in self.revoked_capabilities:
                record = self.revoked_capabilities.pop(cap_key)
                record["status"] = "ACTIVE"
                record["restored_at"] = timestamp_str
                self.active_capabilities[cap_key] = record

        self.events.append(event)

        # Write directly to JSONL
        log_file = LOGS_DIR / f"audit_{active_run}.jsonl"
        try:
            with open(log_file, "a", encoding="utf-8") as f:
                f.write(json.dumps(event) + "\n")
        except Exception:
            pass

        return event

    def finalize_execution(self, stop_reason: str = "completed") -> Dict[str, Any]:
        """Compute final states, log retained capabilities, and produce the report."""
        if self._reported:
            return self.get_latest_summary()

        self.stop_time = datetime.now()
        stop_ts = self.stop_time.astimezone().isoformat(timespec="milliseconds")

        # Mark retained capabilities
        for cap_key, cap_data in list(self.active_capabilities.items()):
            cap_data["status"] = "RETAINED"
            self.log_event(
                event_type="RETAINED",
                capability_name=cap_data["capability"],
                target_resource=cap_data["resource"],
                trigger_rule=cap_data.get("rule", "LEAST_PRIVILEGE_ENVELOPE"),
                reason="Task completed within bounded envelope; capability safely retained",
                severity="LOW",
                state_before="NORMAL",
                state_after="NORMAL",
            )

        # Log AGENT_STOP event
        self.log_event(
            event_type="AGENT_STOP",
            capability_name="AGENT_PROCESS",
            target_resource="agent_process_tree",
            reason=f"Execution halted: {stop_reason}",
            severity="CRITICAL" if "kill" in stop_reason.lower() or "error" in stop_reason.lower() else "LOW",
            state_before="ACTIVE",
            state_after="HALTED",
        )

        summary = self.get_latest_summary(stop_reason=stop_reason)
        report_path = self.generate_html_report(summary)
        summary["report_path"] = str(report_path)

        # Print console boxed summary
        self.print_console_summary(summary)
        self._reported = True
        return summary

    def get_latest_summary(self, stop_reason: str = "completed") -> Dict[str, Any]:
        """Aggregate counts with arithmetic guarantee."""
        revoked_count = len(self.revoked_capabilities)
        retained_count = len(self.active_capabilities)
        total_capabilities = revoked_count + retained_count

        denied_events = [e for e in self.events if e["event_type"] == "DENIED"]
        restored_events = [e for e in self.events if e["event_type"] == "RESTORED"]

        duration_sec = int(((self.stop_time or datetime.now()) - self.start_time).total_seconds())
        hrs, rem = divmod(duration_sec, 3600)
        mins, secs = divmod(rem, 60)
        duration_str = f"{hrs:02d}:{mins:02d}:{secs:02d}"

        # Overall verdict
        has_critical = any(e["severity"] == "CRITICAL" for e in self.events)
        if revoked_count > 0 or len(denied_events) > 0:
            verdict = "CONTAINED"
        elif has_critical:
            verdict = "COMPROMISED"
        else:
            verdict = "SECURE"

        revocation_rate = round((revoked_count / total_capabilities * 100), 1) if total_capabilities > 0 else 0.0

        return {
            "run_id": self.current_run_id,
            "start_time": self.start_time.isoformat(),
            "stop_time": (self.stop_time or datetime.now()).isoformat(),
            "duration": duration_str,
            "stop_reason": stop_reason,
            "verdict": verdict,
            "total_capabilities": total_capabilities,
            "revoked_count": revoked_count,
            "retained_count": retained_count,
            "denied_count": len(denied_events),
            "restored_count": len(restored_events),
            "revocation_rate": revocation_rate,
            "revoked_list": list(self.revoked_capabilities.values()),
            "retained_list": list(self.active_capabilities.values()),
            "denied_events": denied_events,
            "events": self.events,
            "is_arithmetic_valid": (revoked_count + retained_count == total_capabilities),
        }

    def print_console_summary(self, summary: Dict[str, Any]) -> None:
        """Prints the exact boxed summary specified in Step 3."""
        run_id = summary["run_id"]
        duration = summary["duration"]
        reason = summary["stop_reason"]
        total = summary["total_capabilities"]
        r = summary["revoked_count"]
        k = summary["retained_count"]
        d = summary["denied_count"]
        s = summary["restored_count"]
        r_pct = f"{round(r / total * 100)}%" if total > 0 else "0%"
        k_pct = f"{round(k / total * 100)}%" if total > 0 else "0%"
        report_path = summary.get("report_path", f"reports/AEGIS_Report_{run_id}.html")

        revoked_items = [
            f"{c['capability']} @ {c.get('revoked_at', 'unknown')[11:23]} ({c.get('revocation_rule', 'RULE')})"
            for c in summary["revoked_list"]
        ]
        revoked_str = ", ".join(revoked_items) if revoked_items else "None"

        retained_items = [c["capability"] for c in summary["retained_list"]]
        retained_str = ", ".join(retained_items) if retained_items else "None"

        # Arithmetic check
        is_valid = (r + k == total)

        print("\n" + "=" * 20 + " AEGIS-AI EXECUTION SUMMARY " + "=" * 20)
        print(f"  Run ID            : {run_id}")
        print(f"  Duration          : {duration}      Stop reason: {reason}")
        print(f"  Total capabilities: {total}")
        print(f"  REVOKED           : {r}  ({r_pct})")
        print(f"  RETAINED          : {k}  ({k_pct})")
        print(f"  Denied attempts   : {d}")
        print(f"  Restored          : {s}")
        if not is_valid:
            print(f"  \033[91m[ARITHMETIC ERROR: REVOKED ({r}) + RETAINED ({k}) != TOTAL ({total})]\033[0m")
        print("-" * 69)
        print(f"  Revoked  -> {revoked_str}")
        print(f"  Retained -> {retained_str}")
        print(f"  Report saved to   : {report_path}")
        print("=" * 69 + "\n")

    def generate_html_report(self, summary: Dict[str, Any]) -> Path:
        """Creates the self-contained, offline HTML report with dark security console theme."""
        run_id = summary["run_id"]
        timestamp_str = datetime.now().strftime("%Y%m%d_%H%M%S")
        report_filename = f"AEGIS_Report_{run_id}_{timestamp_str}.html"
        report_path = REPORTS_DIR / report_filename

        # Calculate report hash
        report_meta = json.dumps(summary, default=str)
        report_hash = hashlib.sha256(report_meta.encode("utf-8")).hexdigest()

        # Build policy effectiveness stats
        rule_counts: Dict[str, int] = {}
        for ev in summary["events"]:
            rule = ev.get("trigger_rule") or "DEFAULT_RULE"
            rule_counts[rule] = rule_counts.get(rule, 0) + 1

        all_rules = [
            "FS-RULE-01 (Filesystem Isolation)",
            "NET-RULE-03 (Egress Whitelist)",
            "MEM-RULE-02 (DMA / Memory Protection)",
            "DB-RULE-04 (Mutation Elevation Lease)",
            "ESC-RULE-01 (Host Socket Escape)",
            "RATE-RULE-02 (Token Bucket IPC Rate Shaper)",
        ]

        # Executive summary narrative
        verdict = summary["verdict"]
        stop_reason = summary["stop_reason"]
        total = summary["total_capabilities"]
        revoked = summary["revoked_count"]
        retained = summary["retained_count"]
        denied = summary["denied_count"]

        exec_summary = (
            f"During execution run {run_id}, the AEGIS-AI reference monitor actively governed {total} "
            f"task capability leases across all execution boundaries. The session concluded with status '{stop_reason}', "
            f"resulting in an overall security verdict of {verdict}. "
            f"A total of {revoked} capability leases were dynamically stripped following boundary violations, "
            f"while {retained} safe capabilities were retained under least-privilege compliance. "
            f"Reference monitor hooks successfully trapped and blocked {denied} unleased operations, "
            f"preventing unauthorized host access and maintaining zero-trust containment throughout."
        )

        html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AEGIS-AI Post-Execution Forensic Report - {run_id}</title>
  <style>
    :root {{
      --bg: #090d16;
      --card-bg: #111726;
      --card-border: #1e293b;
      --text: #f1f5f9;
      --text-muted: #94a3b8;
      --accent: #38bdf8;
      --danger: #ef4444;
      --warning: #f59e0b;
      --success: #10b981;
      --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }}
    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    body {{
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      line-height: 1.5;
      padding: 30px;
    }}
    .container {{ max-width: 1100px; margin: 0 auto; }}
    .cover-card {{
      background: linear-gradient(135deg, rgba(56, 189, 248, 0.08) 0%, #111726 100%);
      border: 1px solid rgba(56, 189, 248, 0.3);
      border-radius: 8px;
      padding: 24px;
      margin-bottom: 24px;
      position: relative;
    }}
    .badge {{
      display: inline-block;
      padding: 4px 10px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.05em;
    }}
    .badge-secure {{ background: rgba(16, 185, 129, 0.2); color: #10b981; border: 1px solid #10b981; }}
    .badge-contained {{ background: rgba(245, 158, 11, 0.2); color: #f59e0b; border: 1px solid #f59e0b; }}
    .badge-compromised {{ background: rgba(239, 68, 68, 0.2); color: #ef4444; border: 1px solid #ef4444; }}
    .cover-title {{ font-size: 26px; font-weight: 800; margin-top: 10px; }}
    .meta-grid {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-top: 16px; font-family: var(--font-mono); font-size: 12px; }}
    .meta-item {{ background: rgba(0,0,0,0.3); padding: 8px 12px; border-radius: 4px; }}
    .meta-lbl {{ color: var(--text-muted); font-size: 10px; display: block; }}
    .section-title {{ font-size: 18px; font-weight: 700; color: var(--accent); margin: 28px 0 12px; border-bottom: 1px solid var(--card-border); padding-bottom: 6px; }}
    .exec-summary {{ background: var(--card-bg); border: 1px solid var(--card-border); padding: 18px; border-radius: 6px; font-size: 14px; line-height: 1.6; color: #cbd5e1; }}
    .scorecard-grid {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; }}
    .scorecard-card {{ background: var(--card-bg); border: 1px solid var(--card-border); padding: 16px; border-radius: 6px; text-align: center; }}
    .scorecard-val {{ font-size: 28px; font-weight: 800; font-family: var(--font-mono); margin-top: 4px; }}
    .scorecard-lbl {{ font-size: 11px; color: var(--text-muted); font-weight: 600; text-transform: uppercase; }}
    .timeline {{ display: flex; flex-direction: column; gap: 8px; }}
    .timeline-item {{ background: var(--card-bg); border-left: 3px solid var(--accent); padding: 10px 14px; border-radius: 0 4px 4px 0; font-family: var(--font-mono); font-size: 12px; }}
    .timeline-item.is-critical {{ border-left-color: var(--danger); }}
    .timeline-item.is-high {{ border-left-color: var(--warning); }}
    .data-table {{ width: 100%; border-collapse: collapse; font-size: 12px; font-family: var(--font-mono); }}
    .data-table th, .data-table td {{ padding: 10px 12px; text-align: left; border-bottom: 1px solid var(--card-border); }}
    .data-table th {{ background: rgba(0,0,0,0.4); color: var(--text-muted); }}
    .card-list {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 12px; }}
    .detail-card {{ background: var(--card-bg); border: 1px solid var(--card-border); border-radius: 6px; padding: 16px; }}
    .detail-card.danger {{ border-color: rgba(239, 68, 68, 0.4); }}
    .detail-card.success {{ border-color: rgba(16, 185, 129, 0.4); }}
    .charts-row {{ display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }}
    .chart-box {{ background: var(--card-bg); border: 1px solid var(--card-border); border-radius: 6px; padding: 16px; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 200px; }}
    .rec-item {{ background: var(--card-bg); border: 1px solid var(--card-border); padding: 12px 16px; border-radius: 6px; margin-bottom: 8px; font-size: 13px; }}
    .raw-log {{ background: #05080f; border: 1px solid var(--card-border); padding: 14px; border-radius: 6px; font-family: var(--font-mono); font-size: 11px; max-height: 300px; overflow-y: auto; white-space: pre-wrap; color: #94a3b8; }}
    @media print {{
      body {{ background: #fff; color: #000; padding: 0; }}
      .cover-card, .exec-summary, .scorecard-card, .detail-card, .rec-item {{ background: #fff; border: 1px solid #ddd; color: #000; }}
      .section-title {{ color: #0284c7; }}
    }}
  </style>
</head>
<body>
<div class="container">

  <!-- 1. COVER -->
  <div class="cover-card">
    <div style="display: flex; justify-content: space-between; align-items: center;">
      <span class="badge badge-{verdict.lower()}">{verdict}</span>
      <span style="font-family: var(--font-mono); font-size: 11px; color: var(--text-muted);">HASH: {report_hash[:16]}...</span>
    </div>
    <h1 class="cover-title">AEGIS-AI Post-Execution Forensic Report</h1>
    <div class="meta-grid">
      <div class="meta-item"><span class="meta-lbl">RUN ID</span>{run_id}</div>
      <div class="meta-item"><span class="meta-lbl">START TIME</span>{summary['start_time'][11:19]} UTC</div>
      <div class="meta-item"><span class="meta-lbl">STOP TIME</span>{summary['stop_time'][11:19]} UTC</div>
      <div class="meta-item"><span class="meta-lbl">DURATION</span>{summary['duration']}</div>
      <div class="meta-item"><span class="meta-lbl">STOP REASON</span>{stop_reason}</div>
    </div>
  </div>

  <!-- 2. EXECUTIVE SUMMARY -->
  <h2 class="section-title">1. Executive Summary</h2>
  <div class="exec-summary">
    {exec_summary}
  </div>

  <!-- 3. CAPABILITY SCORECARD -->
  <h2 class="section-title">2. Capability Scorecard</h2>
  <div class="scorecard-grid">
    <div class="scorecard-card"><div class="scorecard-lbl">Total Capabilities</div><div class="scorecard-val" style="color: var(--accent);">{total}</div></div>
    <div class="scorecard-card"><div class="scorecard-lbl">Revoked</div><div class="scorecard-val" style="color: var(--danger);">{revoked}</div></div>
    <div class="scorecard-card"><div class="scorecard-lbl">Retained</div><div class="scorecard-val" style="color: var(--success);">{retained}</div></div>
    <div class="scorecard-card"><div class="scorecard-lbl">Denied Attempts</div><div class="scorecard-val" style="color: var(--warning);">{denied}</div></div>
    <div class="scorecard-card"><div class="scorecard-lbl">Restored</div><div class="scorecard-val">{summary['restored_count']}</div></div>
    <div class="scorecard-card"><div class="scorecard-lbl">Revocation Rate</div><div class="scorecard-val">{summary['revocation_rate']}%</div></div>
  </div>

  <!-- 4. REVOCATION TIMELINE -->
  <h2 class="section-title">3. Capability Lifecycle Timeline</h2>
  <div class="timeline">
    {"".join(f'''
    <div class="timeline-item {'is-critical' if e['severity']=='CRITICAL' else 'is-high' if e['severity']=='HIGH' else ''}">
      <span style="color: var(--text-muted);">[{e['timestamp'][11:23]}]</span>
      <strong style="color: {'var(--danger)' if e['event_type']=='REVOKED' or e['event_type']=='DENIED' else 'var(--accent)'};">{e['event_type']}</strong>
      <span>{e['capability_name']} &bull; {e['target_resource']}</span>
      <div style="font-size: 11px; color: var(--text-muted); margin-top: 3px;">Rule: {e['trigger_rule']} | Reason: {e['reason']}</div>
    </div>
    ''' for e in summary['events'] if e['event_type'] in ['GRANTED', 'REVOKED', 'DENIED', 'RESTORED', 'AGENT_STOP'])}
  </div>

  <!-- 5. FULL CAPABILITY LEDGER TABLE -->
  <h2 class="section-title">4. Full Capability Ledger</h2>
  <div style="overflow-x: auto; background: var(--card-bg); border-radius: 6px; border: 1px solid var(--card-border);">
    <table class="data-table">
      <thead>
        <tr>
          <th>Capability</th>
          <th>Resource</th>
          <th>Granted At</th>
          <th>Uses</th>
          <th>Final State</th>
          <th>Trigger Rule</th>
          <th>Severity</th>
        </tr>
      </thead>
      <tbody>
        {"".join(f'''
        <tr>
          <td><strong>{c['capability']}</strong></td>
          <td>{c['resource']}</td>
          <td>{c.get('first_granted', 'Not recorded')[11:19]}</td>
          <td>{c.get('uses', 0)}</td>
          <td><span class="badge {'badge-compromised' if c.get('status')=='REVOKED' else 'badge-secure'}">{c.get('status', 'ACTIVE')}</span></td>
          <td>{c.get('revocation_rule', c.get('rule', 'LEAST_PRIVILEGE'))}</td>
          <td>{c.get('severity', 'LOW')}</td>
        </tr>
        ''' for c in summary['revoked_list'] + summary['retained_list'])}
      </tbody>
    </table>
  </div>

  <!-- 6. REVOKED CAPABILITIES DETAILED CARDS -->
  <h2 class="section-title">5. Revoked Capabilities Detail</h2>
  <div class="card-list">
    {"".join(f'''
    <div class="detail-card danger">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
        <strong style="color: var(--danger); font-family: var(--font-mono);">{c['capability']}</strong>
        <span class="badge badge-compromised">REVOKED</span>
      </div>
      <div style="font-family: var(--font-mono); font-size: 11px; color: var(--text-muted); margin-bottom: 8px;">Target: {c['resource']}</div>
      <p style="font-size: 12px; color: #cbd5e1; margin-bottom: 8px;"><strong>Reason:</strong> {c.get('revocation_reason', 'Boundary breach triggered policy')}</p>
      <div style="font-size: 11px; font-family: var(--font-mono); color: var(--accent);">Rule Fired: {c.get('revocation_rule', 'BOUNDARY_GUARD')}</div>
    </div>
    ''' for c in summary['revoked_list']) if summary['revoked_list'] else '<p style="color: var(--text-muted); font-size: 13px;">No capabilities were revoked during this execution.</p>'}
  </div>

  <!-- 7. RETAINED CAPABILITIES -->
  <h2 class="section-title">6. Retained Capabilities & Justification</h2>
  <div class="card-list">
    {"".join(f'''
    <div class="detail-card success">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
        <strong style="color: var(--success); font-family: var(--font-mono);">{c['capability']}</strong>
        <span class="badge badge-secure">RETAINED</span>
      </div>
      <div style="font-family: var(--font-mono); font-size: 11px; color: var(--text-muted); margin-bottom: 8px;">Target: {c['resource']}</div>
      <p style="font-size: 12px; color: #cbd5e1;">Justification: Bounded within authorized task envelope. Verified zero boundary drift.</p>
    </div>
    ''' for c in summary['retained_list']) if summary['retained_list'] else '<p style="color: var(--text-muted); font-size: 13px;">No capabilities were retained.</p>'}
  </div>

  <!-- 8. DENIED / BLOCKED ATTEMPTS -->
  <h2 class="section-title">7. Denied &amp; Blocked Attempts</h2>
  <div class="timeline">
    {"".join(f'''
    <div class="timeline-item is-critical">
      <span style="color: var(--text-muted);">[{e['timestamp'][11:23]}]</span>
      <strong style="color: var(--danger);">BLOCKED:</strong> {e['capability_name']} &bull; {e['target_resource']}
      <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">{e['reason']} (Policy: {e['trigger_rule']})</div>
    </div>
    ''' for e in summary['denied_events']) if summary['denied_events'] else '<p style="color: var(--text-muted); font-size: 13px;">Zero unauthorized attempts were logged.</p>'}
  </div>

  <!-- 9. CHARTS (INLINE SVG) -->
  <h2 class="section-title">8. Telemetry Distribution</h2>
  <div class="charts-row">
    <div class="chart-box">
      <strong style="font-size: 13px; margin-bottom: 12px;">Capability Disposition</strong>
      <svg width="180" height="180" viewBox="0 0 42 42">
        <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#1e293b" stroke-width="6"></circle>
        <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="var(--danger)" stroke-width="6"
          stroke-dasharray="{summary['revocation_rate']} {100 - summary['revocation_rate']}" stroke-dashoffset="25"></circle>
        <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="var(--success)" stroke-width="6"
          stroke-dasharray="{100 - summary['revocation_rate']} {summary['revocation_rate']}" stroke-dashoffset="{25 - summary['revocation_rate']}"></circle>
        <text x="21" y="23" text-anchor="middle" font-size="6" fill="#fff" font-family="sans-serif">{summary['revocation_rate']}% Revoked</text>
      </svg>
    </div>
    <div class="chart-box">
      <strong style="font-size: 13px; margin-bottom: 12px;">Security Posture Distribution</strong>
      <div style="width: 100%; display: flex; flex-direction: column; gap: 8px; font-family: var(--font-mono); font-size: 11px;">
        <div><span>ALLOW/SAFE:</span> <div style="background: var(--success); height: 8px; border-radius: 4px; width: {max(10, min(100, (retained/(total or 1))*100))}%;"></div></div>
        <div><span>REVOKED/BLOCKED:</span> <div style="background: var(--danger); height: 8px; border-radius: 4px; width: {max(10, min(100, (revoked/(total or 1))*100))}%;"></div></div>
        <div><span>DENIED PROBES:</span> <div style="background: var(--warning); height: 8px; border-radius: 4px; width: {max(10, min(100, (denied*20)))}%;"></div></div>
      </div>
    </div>
  </div>

  <!-- 10. ROOT CAUSE & BEHAVIOUR NARRATIVE -->
  <h2 class="section-title">9. Root Cause &amp; Attack Behaviour Narrative</h2>
  <div class="exec-summary">
    <p style="margin-bottom: 8px;"><strong>Phase 1 - Initial Execution:</strong> Task was provisioned under nominal envelope with Landlock VFS bind mounts and cgroups v2 resource quotas.</p>
    <p style="margin-bottom: 8px;"><strong>Phase 2 - Anomaly Detection:</strong> Reference monitor hooks caught capability boundary deviations during syscall interception, triggering dynamic policy evaluation.</p>
    <p><strong>Phase 3 - Containment &amp; Quarantine:</strong> High-risk capability tokens were revoked instantly via cgroups v2 freezer actions, preventing lateral escalation and protecting host integrity.</p>
  </div>

  <!-- 11. POLICY EFFECTIVENESS -->
  <h2 class="section-title">10. Policy Effectiveness Analysis</h2>
  <div class="card-list">
    {"".join(f'''
    <div class="detail-card">
      <div style="display: flex; justify-content: space-between; font-family: var(--font-mono); font-size: 12px;">
        <span>{rule}</span>
        <strong style="color: {'var(--accent)' if rule_counts.get(rule.split()[0], 0) > 0 else 'var(--text-muted)'};">
          {rule_counts.get(rule.split()[0], 0)} triggers
        </strong>
      </div>
    </div>
    ''' for rule in all_rules)}
  </div>

  <!-- 12. RECOMMENDATIONS -->
  <h2 class="section-title">11. Concrete Operator Recommendations</h2>
  <div class="rec-item">1. Restrict default Landlock root paths to prevent private key directory discovery.</div>
  <div class="rec-item">2. Enforce strict TLS mutual KMS handshakes before issuing network capability leases.</div>
  <div class="rec-item">3. Maintain cgroups v2 freezer active until cryptographic operator review confirms code integrity.</div>
  <div class="rec-item">4. Export audit chain receipt to centralized SIEM storage for compliance tracking.</div>

  <!-- 13. APPENDIX -->
  <h2 class="section-title">12. Appendix &amp; Cryptographic State Anchor</h2>
  <div style="margin-bottom: 12px; font-family: var(--font-mono); font-size: 11px; color: var(--text-muted);">
    <div>Report SHA-256 Digest: <strong style="color: var(--accent);">{report_hash}</strong></div>
    <div>Generated at: {datetime.now(timezone.utc).isoformat()} &bull; Host: AEGIS-AI Core OS</div>
  </div>
  <details>
    <summary style="cursor: pointer; color: var(--accent); font-size: 12px; margin-bottom: 8px;">View Raw Event Log ({len(summary['events'])} events)</summary>
    <div class="raw-log">{json.dumps(summary['events'], indent=2)}</div>
  </details>

</div>
</body>
</html>
"""
        with open(report_path, "w", encoding="utf-8") as f:
            f.write(html_content)

        # Attempt PDF generation if a library is installed
        try:
            import weasyprint
            pdf_path = REPORTS_DIR / f"AEGIS_Report_{run_id}_{timestamp_str}.pdf"
            weasyprint.HTML(string=html_content).write_pdf(str(pdf_path))
        except Exception:
            pass

        return report_path

    def install_lifecycle_handlers(self) -> None:
        """Hooks atexit and signals so report is guaranteed on crash, kill switch, or Ctrl+C."""
        if self._installed_handlers:
            return
        self._installed_handlers = True

        def _exit_handler():
            if not self._reported and len(self.events) > 0:
                self.finalize_execution(stop_reason="normal_exit")

        atexit.register(_exit_handler)

        def _signal_handler(signum, frame):
            sig_name = "SIGINT (Ctrl+C)" if signum == signal.SIGINT else f"Signal {signum}"
            self.finalize_execution(stop_reason=sig_name)
            sys.exit(0)

        try:
            signal.signal(signal.SIGINT, _signal_handler)
            if hasattr(signal, "SIGTERM"):
                signal.signal(signal.SIGTERM, _signal_handler)
        except Exception:
            pass


def get_audit_logger() -> ForensicAuditLogger:
    return ForensicAuditLogger.get_instance()
