import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function GlobalSearch({ onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ productos: [], clientes: [], ventas: [] });
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    inputRef.current?.focus();
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const flatResults = useCallback(() => {
    const items = [];
    if (results.productos.length) items.push({ type: 'Productos', items: results.productos.map(r => ({ ...r, _type: 'producto' })) });
    if (results.clientes.length) items.push({ type: 'Clientes', items: results.clientes.map(r => ({ ...r, _type: 'cliente' })) });
    if (results.ventas.length) items.push({ type: 'Ventas', items: results.ventas.map(r => ({ ...r, _type: 'venta' })) });
    return items;
  }, [results]);

  useEffect(() => {
    if (query.length < 2) { setResults({ productos: [], clientes: [], ventas: [] }); return; }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get(`/buscar?q=${encodeURIComponent(query)}`);
        setResults(res.data);
        setSelectedIndex(0);
      } catch (e) {}
      setLoading(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const groups = flatResults();
  const totalItems = groups.reduce((s, g) => s + g.items.length, 0);

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIndex(i => Math.min(i + 1, totalItems - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIndex(i => Math.max(i - 1, 0)); }
    if (e.key === 'Enter') {
      e.preventDefault();
      let idx = 0;
      for (const group of groups) {
        for (const item of group.items) {
          if (idx === selectedIndex) {
            handleSelect(item);
            return;
          }
          idx++;
        }
      }
    }
  };

  const handleSelect = (item) => {
    onClose();
    if (item._type === 'producto') navigate('/dashboard-admin', { state: { section: 'productos' } });
    else if (item._type === 'cliente') navigate('/dashboard-admin', { state: { section: 'usuarios' } });
    else if (item._type === 'venta') navigate('/dashboard-admin', { state: { section: 'ventas' } });
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md z-[9999] flex items-start justify-center pt-[15vh]" onClick={onClose}>
      <div className="glass-panel-glow rounded-2xl shadow-2xl w-full max-w-2xl max-h-[70vh] overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center border-b border-white/10 px-4">
          <i className="fas fa-search text-slate-500 mr-3"></i>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Buscar productos, clientes, ventas... (Ctrl+K)"
            className="flex-1 py-4 bg-transparent border-none outline-none text-white text-lg placeholder-slate-500"
          />
          {loading && <i className="fas fa-spinner fa-spin text-slate-400"></i>}
          <button onClick={onClose} className="ml-2 text-slate-500 hover:text-white text-xs border border-white/10 px-2 py-1 rounded-lg">ESC</button>
        </div>
        <div className="overflow-y-auto max-h-[55vh]">
          {query.length < 2 ? (
            <div className="p-8 text-center text-slate-500">
              <i className="fas fa-search text-3xl mb-3 block text-slate-600"></i>
              <p>Escribe al menos 2 caracteres para buscar</p>
              <p className="text-xs mt-2">Busca por nombre, código, email, vendedor...</p>
            </div>
          ) : totalItems === 0 && !loading ? (
            <div className="p-8 text-center text-slate-500">
              <i className="fas fa-inbox text-3xl mb-3 block text-slate-600"></i>
              <p>No se encontraron resultados para "{query}"</p>
            </div>
          ) : (
            <div>
              {groups.map((group, gi) => {
                let idxOffset = 0;
                for (let g = 0; g < gi; g++) idxOffset += groups[g].items.length;
                return (
                  <div key={group.type}>
                    <div className="px-4 py-2 text-[10px] font-mono font-semibold text-slate-500 uppercase bg-white/[0.02]">{group.type} ({group.items.length})</div>
                    {group.items.map((item, ii) => {
                      const idx = idxOffset + ii;
                      return (
                        <div key={item.id || idx}
                          className={`flex items-center px-4 py-3 cursor-pointer transition ${idx === selectedIndex ? 'bg-white/10' : 'hover:bg-white/[0.02]'}`}
                          onClick={() => handleSelect(item)}
                          onMouseEnter={() => setSelectedIndex(idx)}>
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs mr-3 no-light-override ${
                            item._type === 'producto' ? 'bg-blue-500' : item._type === 'cliente' ? 'bg-emerald-500' : 'bg-purple-500'
                          }`}>
                            <i className={`fas ${item._type === 'producto' ? 'fa-box' : item._type === 'cliente' ? 'fa-user' : 'fa-receipt'}`}></i>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-slate-200 truncate text-sm">{item.nombre || item.producto_nombre}</p>
                            <p className="text-xs text-slate-500 truncate">
                              {item._type === 'producto' && `${item.categoria} — Bs. ${item.precio} — Stock: ${item.stock}`}
                              {item._type === 'cliente' && `${item.email} ${item.telefono ? '— ' + item.telefono : ''}`}
                              {item._type === 'venta' && `Bs. ${item.total} — ${item.vendedor} — ${item.fecha}`}
                            </p>
                          </div>
                          {item._type === 'producto' && <span className={`text-[10px] font-mono font-medium px-2 py-1 rounded-lg ${item.stock <= 0 ? 'bg-rose-500/10 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'}`}>{item.stock}</span>}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
