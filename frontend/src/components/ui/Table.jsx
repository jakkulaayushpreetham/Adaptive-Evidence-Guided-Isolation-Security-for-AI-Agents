import React, { useState } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';
import './Table.css';

export default function Table({
  columns = [],
  data = [],
  keyField = 'id',
  dense = false,
  onRowClick,
  emptyText = 'No data available',
  className = '',
}) {
  const [sortField, setSortField] = useState(null);
  const [sortAsc, setSortAsc] = useState(true);

  const handleSort = (field) => {
    if (!field) return;
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const sortedData = React.useMemo(() => {
    if (!sortField) return data;
    return [...data].sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];
      if (valA === valB) return 0;
      if (valA === null || valA === undefined) return 1;
      if (valB === null || valB === undefined) return -1;
      return sortAsc ? (valA > valB ? 1 : -1) : (valA < valB ? 1 : -1);
    });
  }, [data, sortField, sortAsc]);

  return (
    <div className={`table-container ${dense ? 'table-dense' : ''} ${className}`}>
      <table className="table-element">
        <thead className="table-header">
          <tr>
            {columns.map((col) => {
              const isSorted = sortField === col.field;
              return (
                <th
                  key={col.field || col.header}
                  style={{ width: col.width }}
                  className={`table-th ${col.sortable ? 'sortable' : ''} ${col.align ? `align-${col.align}` : ''}`}
                  onClick={() => col.sortable && handleSort(col.field)}
                >
                  <div className="th-content">
                    <span>{col.header}</span>
                    {col.sortable && isSorted && (
                      <span className="sort-icon">
                        {sortAsc ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      </span>
                    )}
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="table-body">
          {sortedData.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="table-empty">
                {emptyText}
              </td>
            </tr>
          ) : (
            sortedData.map((row, index) => {
              const isClickable = Boolean(onRowClick);
              return (
                <tr
                  key={row[keyField] || index}
                  onClick={() => onRowClick && onRowClick(row)}
                  className={`table-row ${isClickable ? 'clickable' : ''} ${row._flash ? 'flash-update' : ''}`}
                  style={{ '--flash-color': row._flashColor }}
                >
                  {columns.map((col) => (
                    <td
                      key={col.field || col.header}
                      className={`table-td ${col.align ? `align-${col.align}` : ''} ${col.mono ? 'mono' : ''}`}
                    >
                      {col.render ? col.render(row[col.field], row, index) : row[col.field]}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
