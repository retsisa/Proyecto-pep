import React from 'react';

export default function LoadingSpinner({ text = 'Cargando...' }) {
  return (
    <div className="fixed inset-0 bg-[#020617] text-white flex flex-col items-center justify-center z-[999999]">
      <div className="relative flex items-center justify-center">
        <div className="absolute w-24 h-24 bg-purple-500/20 rounded-full blur-xl animate-pulse" />
        <div className="w-12 h-12 rounded-full border-2 border-purple-500/10 border-t-purple-400 border-r-purple-400 animate-spin" />
        <div className="w-8 h-8 rounded-full border-2 border-teal-500/10 border-b-teal-400 border-l-teal-400 animate-spin absolute" style={{ animationDirection: 'reverse', animationDuration: '0.8s' }} />
      </div>
      <span className="text-xs font-mono tracking-widest text-slate-400 uppercase mt-4 block">{text}</span>
    </div>
  );
}
