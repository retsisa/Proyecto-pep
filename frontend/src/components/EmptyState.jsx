import React from 'react';

export default function EmptyState({ icon = 'fa-inbox', title = 'Sin datos', message = 'No hay información disponible', action, actionText = 'Agregar' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-20 h-20 bg-white/5 border border-white/5 rounded-full flex items-center justify-center mb-4">
        <i className={`fas ${icon} text-3xl text-slate-500`}></i>
      </div>
      <h3 className="text-lg font-semibold text-slate-300 mb-2">{title}</h3>
      <p className="text-sm text-slate-500 mb-6">{message}</p>
      {action && (
        <button onClick={action} className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-5 py-2 rounded-xl hover:shadow-lg hover:shadow-purple-500/25 text-sm font-medium transition cursor-pointer no-light-override">
          <i className="fas fa-plus mr-2"></i>{actionText}
        </button>
      )}
    </div>
  );
}
