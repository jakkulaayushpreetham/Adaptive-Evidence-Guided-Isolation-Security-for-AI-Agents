import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import './PathText.css';

/**
 * Renders resource paths with middle-directory truncation that ALWAYS
 * keeps the filename 100% intact without mid-name truncation.
 * e.g., "/workspace/input/cloudtrail_events.json" -> "/workspace/…/cloudtrail_events.json"
 */
export function formatSmartPath(str, maxLength = 34) {
  if (!str || str.length <= maxLength) return str;

  const parts = str.split('/');
  if (parts.length > 1) {
    const filename = parts[parts.length - 1];
    // Keep entire filename intact
    const root = parts[0] ? parts[0] : (parts[1] ? `/${parts[1]}` : '/');
    if (root.length + filename.length + 3 <= maxLength) {
      return `${root}/…/${filename}`;
    }
    return `…/${filename}`;
  }

  return str;
}

export default function PathText({
  path,
  maxLength = 32,
  copyable = true,
  className = '',
}) {
  const [copied, setCopied] = useState(false);

  if (!path) return <span className="mono text-muted">—</span>;

  const displayPath = formatSmartPath(path, maxLength);

  const handleCopy = (e) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(path);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <span
      className={`path-text-wrapper mono ${className}`}
      title={`Full Path: ${path}\n(Click to copy)`}
    >
      <span className="path-text-content">{displayPath}</span>
      {copyable && (
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy full path"
          title={copied ? 'Copied to clipboard!' : 'Copy full path'}
          className={`path-copy-btn ${copied ? 'is-copied' : ''}`}
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
        </button>
      )}
    </span>
  );
}
