import React, { useState, useMemo } from 'react';
import './DataTable.css';

export default function DataTable({
  columns = [],
  data = [],
  keyField = 'id',
  dense = true,
  onRowClick = null,
  selectedId = null,
  emptyText = 'No telemetry records matching filter',
  className = '',
}) {
  const [sortField, setSortField] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc'); // 'asc' | 'desc'

  const handleHeaderClick = (col) => {
    if (!col.sortable) return;
    if (sortField === col.field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(col.field);
      setSortDirection('asc');
    }
  };

  const sortedData = useMemo(() => {
    if (!sortField) return data;
    return [...data].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (aVal === bVal) return 0;
      if (aVal === null || aVal === undefined) return 1;
      if (bVal === null || bVal === undefined) return -1;
      const compare = aVal < bVal ? -1 : 1;
      return sortDirection === 'asc' ? compare : -compare;
    });
  }, [data, sortField, sortDirection]);

  return (
    <div className={`aegis-datatable-wrapper ${dense ? 'is-dense' : ''} ${className}`}>
      <table className="aegis-datatable">
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.field}
                style={{ width: col.width, textAlign: col.align || 'left' }}
                className={`${col.sortable ? 'is-sortable' : ''} ${
                  sortField === col.field ? `is-sorted-${sortDirection}` : ''
                }`}
                onClick={() => handleHeaderClick(col)}
              >
                <div className="th-content" style={{ justifyContent: col.align === 'right' ? 'flex-end' : 'flex-start' }}>
                  <span>{col.header}</span>
                  {col.sortable && sortField === col.field && (
                    <span className="sort-arrow">{sortDirection === 'asc' ? '▲' : '▼'}</span>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedData.length === 0 ? (
            <tr className="datatable-empty-row">
              <td colSpan={columns.length} className="datatable-empty-cell">
                <div className="datatable-empty-msg mono">{emptyText}</div>
              </td>
            </tr>
          ) : (
            sortedData.map((row, idx) => {
              const rowKey = row[keyField] || idx;
              const isSelected = selectedId !== null && rowKey === selectedId;

              return (
                <tr
                  key={rowKey}
                  onClick={() => onRowClick && onRowClick(row)}
                  tabIndex={onRowClick ? 0 : undefined}
                  onKeyDown={(e) => {
                    if (onRowClick && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      onRowClick(row);
                    }
                  }}
                  className={`datatable-row ${onRowClick ? 'is-clickable' : ''} ${
                    isSelected ? 'is-selected' : ''
                  }`}
                >
                  {columns.map((col) => {
                    const val = row[col.field];
                    const content = col.render ? col.render(val, row) : val;

                    return (
                      <td
                        key={col.field}
                        style={{ textAlign: col.align || 'left' }}
                        className={`${col.mono ? 'mono' : ''}`}
                      >
                        {content}
                      </td>
                    );
                  })}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
