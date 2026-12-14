import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTheme } from './ThemeProvider';

export default function Sidebar({ title, icon, items, user, onLogout, activeSection, onSectionChange, collapsed, onToggle }) {
  const navigate = useNavigate();
  const { dark, toggle: toggleTheme } = useTheme();

  return (
    <aside className={`h-screen border-r border-white/10 flex flex-col justify-between transition-all duration-300 relative bg-slate-950/40 z-50 ${collapsed ? 'w-20' : 'w-64'}`}>
      
      {/* Absolute top glow flare */}
      <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-purple-500/30 to-transparent pointer-events-none" />

      <div className="p-4 space-y-6 flex-1 flex flex-col">
        {/* Branch Title header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/5">
          <div className="flex items-center gap-2.5 min-w-0 cursor-pointer" onClick={() => navigate('/')}>
            <div className="p-2 bg-gradient-to-tr from-purple-600 to-indigo-600 text-white rounded-xl shrink-0">
              <i className={`fas ${icon || 'fa-boxes'}`} />
            </div>
            {!collapsed && (
              <div className="truncate">
                <span className="font-display font-bold text-sm block tracking-tight text-white">{title}</span>
                <span className="text-[9px] font-mono tracking-wider block text-slate-500 uppercase">Comercial XYZ</span>
              </div>
            )}
          </div>
          {onToggle && (
            <button onClick={onToggle} className="p-1 border border-white/5 rounded-lg text-slate-400 hover:text-white shrink-0 cursor-pointer">
              <i className={`fas fa-chevron-${collapsed ? 'right' : 'left'} text-xs`}></i>
            </button>
          )}
        </div>

        {/* User Identity Box */}
        {!collapsed && user && (
          <div className="bg-slate-950/50 border border-white/5 rounded-xl p-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-purple-500/10 text-purple-400 rounded-full flex items-center justify-center font-bold text-xs font-mono shrink-0">
                {user.nombre ? user.nombre.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="min-w-0 flex-1">
                <span className="block text-xs font-bold text-slate-200 truncate">{user.nombre || 'Usuario'}</span>
                <span className="block text-[8px] font-mono uppercase text-teal-400 tracking-widest">{user.rol || user.email}</span>
              </div>
            </div>
          </div>
        )}

        {/* Nav list */}
        <nav className="space-y-1 flex-1">
          {items.map((it) => (
            <button
              key={it.key}
              onClick={() => onSectionChange(it.key)}
              title={collapsed ? it.label : ''}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left font-sans text-xs transition relative group cursor-pointer ${
                activeSection === it.key ? 'bg-white/10 text-white font-semibold' : 'text-slate-400 hover:bg-white/[0.02] hover:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <i className={`fas ${it.icon} w-4 text-center shrink-0 ${activeSection === it.key ? 'text-purple-400' : 'text-slate-500'}`} />
                {!collapsed && <span className="truncate">{it.label}</span>}
              </div>
              {it.badge && it.badge > 0 && !collapsed && (
                <span className="px-1.5 py-0.5 bg-rose-600 text-white text-[8px] font-mono font-bold rounded-full">{it.badge}</span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Footer controls */}
      <div className="p-4 border-t border-white/5 space-y-2 shrink-0 bg-slate-950/20">
        <button
          onClick={toggleTheme}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-400 hover:text-white rounded-xl text-xs text-left cursor-pointer font-sans"
        >
          {dark ? <i className="fas fa-sun text-amber-400 shrink-0"></i> : <i className="fas fa-moon text-slate-500 shrink-0"></i>}
          {!collapsed && <span>Modo {dark ? 'Oscuro' : 'Claro'}</span>}
        </button>

        <button
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-rose-400 hover:text-rose-300 bg-rose-500/5 hover:bg-rose-500/10 border border-rose-500/10 rounded-xl text-xs text-left cursor-pointer font-sans"
        >
          <i className="fas fa-sign-out-alt shrink-0"></i>
          {!collapsed && <span>Cerrar Sesión</span>}
        </button>
      </div>
    </aside>
  );
}
