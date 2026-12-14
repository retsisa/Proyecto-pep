import React from 'react';

export default function Modal({ isOpen, onClose, title, children, size = 'md' }) {
  if (!isOpen) return null;
  const sizes = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-xl', '2xl': 'max-w-2xl', full: 'max-w-4xl' };
  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className={`glass-panel-glow w-full ${sizes[size] || sizes.md} max-h-[90vh] overflow-y-auto rounded-2xl`} onClick={e => e.stopPropagation()}>
        {title && (
          <div className="flex justify-between items-center p-5 border-b border-white/10">
            <h3 className="text-lg font-bold text-white">{title}</h3>
            <button onClick={onClose} className="text-slate-400 hover:text-white p-1 cursor-pointer">
              <i className="fas fa-times text-lg"></i>
            </button>
          </div>
        )}
        <div className="p-5 text-slate-200">{children}</div>
      </div>
    </div>
  );
}
