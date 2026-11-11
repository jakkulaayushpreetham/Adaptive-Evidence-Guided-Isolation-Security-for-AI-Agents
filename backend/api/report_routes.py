"""
API endpoints for AEGIS-AI Post-Execution Forensic Reports.
Provides download of the generated HTML report and real-time execution capability scorecard.
"""
from __future__ import annotations

from pathlib import Path
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import FileResponse

from backend.audit.audit_log import get_audit_logger, REPORTS_DIR

router = APIRouter(prefix="/api/reports", tags=["Forensic Reports"])


@router.get("/latest")
def get_latest_report_summary():
    """Returns the latest post-execution capability summary and scorecard."""
    logger = get_audit_logger()
    summary = logger.get_latest_summary()
    
    # Check if a report file exists in reports/
    report_files = sorted(REPORTS_DIR.glob("AEGIS_Report_*.html"), key=lambda p: p.stat().st_mtime, reverse=True)
    if report_files:
        summary["report_path"] = str(report_files[0])
        summary["report_filename"] = report_files[0].name
    return summary


@router.get("/download")
def download_latest_report(filename: str | None = Query(default=None)):
    """Serves the latest or requested self-contained forensic HTML report."""
    if filename:
        target = REPORTS_DIR / filename
        if target.exists() and target.is_file():
            return FileResponse(
                path=target,
                filename=target.name,
                media_type="text/html",
            )

    # Fallback to the latest report in reports/
    report_files = sorted(REPORTS_DIR.glob("AEGIS_Report_*.html"), key=lambda p: p.stat().st_mtime, reverse=True)
    if not report_files:
        # Generate one on the fly if needed
        logger = get_audit_logger()
        summary = logger.finalize_execution(stop_reason="operator_report_request")
        latest_path = Path(summary["report_path"])
        if latest_path.exists():
            return FileResponse(
                path=latest_path,
                filename=latest_path.name,
                media_type="text/html",
            )
        raise HTTPException(status_code=404, detail="No forensic reports generated yet.")

    latest = report_files[0]
    return FileResponse(
        path=latest,
        filename=latest.name,
        media_type="text/html",
    )


@router.post("/finalize")
def finalize_report(reason: str = "manual_stop"):
    """Explicitly finalizes current run and generates the report (e.g. from kill switch or stop button)."""
    logger = get_audit_logger()
    summary = logger.finalize_execution(stop_reason=reason)
    return summary
