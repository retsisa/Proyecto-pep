import React, { useState, useMemo, useCallback } from 'react';

export default function DataTable({
  columns, data, pageSize = 10, searchable = true,
  searchPlaceholder = 'Buscar...', emptyMessage = 'No hay datos disponibles',
  viewMode: initialView = 'table', onViewChange, onRowDoubleClick,
  cardRender, cardKey = 'id'
}) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const [viewMode, setViewMode] = useState(initialView);
  const [editCell, setEditCell] = useState(null);

  const filtered = useMemo(() => {
    if (!search) return data;
    const q = search.toLowerCase();
    return data.filter(row =>
      columns.some(col => {
        const val = col.accessor ? row[col.accessor] : row[col.key];
        return val != null && String(val).toLowerCase().includes(q);
      })
    );
  }, [data, search, columns]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    return [...filtered].sort((a, b) => {
      const va = a[sortKey], vb = b[sortKey];
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === 'number') return sortDir === 'asc' ? va - vb : vb - va;
      return sortDir === 'asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
    });
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const paginated = sorted.slice((page - 1) * pageSize, page * pageSize);

  const handleSort = useCallback((key) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  }, [sortKey]);

  React.useEffect(() => { setPage(1); }, [search]);

  const toggleView = () => {
    const next = viewMode === 'table' ? 'cards' : 'table';
    setViewMode(next);
    if (onViewChange) onViewChange(next);
  };

  const handleDoubleClick = (row, col, i) => {
    if (onRowDoubleClick) onRowDoubleClick(row, col, i);
  };

  const getCellValue = (row, col) => {
    if (col.render) return col.render(row, 0);
    return row[col.accessor || col.key];
  };

  return (
    <div className="font-sans text-xs">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        {searchable && (
          <div className="relative flex-1 max-w-md">
            <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"></i>
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-slate-950/80 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none" />
          </div>
        )}
        <div className="flex items-center space-x-2 text-sm">
          <button onClick={toggleView}
            className={`px-3 py-1.5 border border-white/10 rounded-xl transition text-xs ${viewMode === 'cards' ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white hover:bg-white/[0.02]'}`}>
            <i className={`fas ${viewMode === 'cards' ? 'fa-table' : 'fa-th'} mr-1`}></i>
            {viewMode === 'cards' ? 'Tabla' : 'Tarjetas'}
          </button>
        </div>
      </div>

      {viewMode === 'table' ? (
        <div className="overflow-x-auto border border-white/5 rounded-xl">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.02]">
                {columns.map(col => (
                  <th key={col.key || col.accessor}
                    className={`px-4 py-3 text-[10px] font-mono text-slate-400 uppercase tracking-wider font-semibold ${col.sortable !== false ? 'cursor-pointer hover:text-white select-none' : ''}`}
                    onClick={() => { if (col.sortable !== false) handleSort(col.accessor || col.key); }}>
                    <div className="flex items-center gap-1">
                      <span>{col.header}</span>
                      {(col.sortable !== false) && sortKey === (col.accessor || col.key) && (
                        <i className={`fas fa-chevron-${sortDir === 'asc' ? 'up' : 'down'} text-[8px]`}></i>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="text-center py-12 text-slate-500">
                    <i className="fas fa-inbox text-3xl mb-2 block text-slate-600"></i>
                    {emptyMessage}
                  </td>
                </tr>
              ) : paginated.map((row, i) => (
                <tr key={row.id || i} className="hover:bg-white/[0.01] transition-colors">
                  {columns.map(col => (
                    <td key={col.key || col.accessor}
                      onDoubleClick={() => handleDoubleClick(row, col, i)}
                      className={`px-4 py-3 text-slate-300 ${col.className || ''} ${onRowDoubleClick ? 'cursor-pointer' : ''}`}>
                      {getCellValue(row, col)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {paginated.length === 0 ? (
            <div className="col-span-full text-center py-12 text-slate-500">
              <i className="fas fa-inbox text-3xl mb-2 block text-slate-600"></i>
              {emptyMessage}
            </div>
          ) : paginated.map((row, i) => (
            <div key={row[cardKey] || i}
              className="glass-panel rounded-xl p-4 hover:border-white/20 transition cursor-pointer"
              onDoubleClick={() => onRowDoubleClick && onRowDoubleClick(row, null, i)}>
              {cardRender ? cardRender(row, i) : columns.map(col => (
                <div key={col.key || col.accessor} className="flex justify-between py-1.5 border-b border-white/5 last:border-0">
                  <span className="text-[10px] text-slate-500 font-mono uppercase">{col.header}</span>
                  <span className="text-xs text-slate-300">{getCellValue(row, col)}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/5">
          <span className="text-[10px] font-mono text-slate-500">
            {sorted.length} resultado(s) — Pág. {page} de {totalPages}
          </span>
          <div className="flex space-x-2">
            <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}
              className="p-1.5 px-3 border border-white/5 rounded text-xs text-slate-400 hover:bg-white/5 disabled:opacity-30 cursor-pointer">
              <i className="fas fa-chevron-left"></i>
            </button>
            <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}
              className="p-1.5 px-3 border border-white/5 rounded text-xs text-slate-400 hover:bg-white/5 disabled:opacity-30 cursor-pointer">
              <i className="fas fa-chevron-right"></i>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
