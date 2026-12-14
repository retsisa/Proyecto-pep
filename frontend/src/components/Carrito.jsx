import React from 'react';

function Carrito({ items, onEliminar, subtotal, descuento, total, descuentoPorcentaje, onFinalizar, clienteOptions, clienteId, onClienteChange }) {
  return (
    <div className="glass-panel rounded-xl p-6">
      <h3 className="text-xl font-bold text-white mb-4">Carrito de Compras</h3>
      <div className="max-h-96 overflow-y-auto mb-4 space-y-2">
        {items.length === 0 ? (
          <p className="text-slate-500 text-center py-4 text-sm">Carrito vacío</p>
        ) : items.map(item => (
          <div key={item.id} className="flex justify-between items-center border-b border-white/5 pb-2">
            <div>
              <span className="font-semibold text-slate-200 text-sm">{item.nombre}</span><br />
              <span className="text-xs text-slate-400">{item.cantidad} x Bs. {item.precio}</span>
            </div>
            <div>
              <span className="font-bold text-slate-200 text-sm">Bs. {(item.precio * item.cantidad).toFixed(2)}</span>
              {onEliminar && (
                <button onClick={() => onEliminar(item.id)} className="ml-3 text-rose-500 hover:text-rose-400">
                  <i className="fas fa-trash"></i>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 pt-4 space-y-2 text-sm">
        <div className="flex justify-between text-slate-400"><span>Subtotal:</span><span className="text-slate-200">Bs. {subtotal.toFixed(2)}</span></div>
        <div className="flex justify-between text-slate-400"><span>Descuento:</span><span className="text-emerald-400">Bs. {descuento.toFixed(2)} ({descuentoPorcentaje}%)</span></div>
        <div className="flex justify-between font-bold text-base text-white"><span>Total:</span><span>Bs. {total.toFixed(2)}</span></div>
      </div>
      {clienteOptions && onClienteChange && (
        <select value={clienteId} onChange={e => onClienteChange(e.target.value)} className="w-full bg-slate-950/80 border border-white/10 rounded-xl p-2 mb-4 mt-4 text-sm text-slate-200 focus:outline-none">
          <option value="">Cliente sin registrar</option>
          {clienteOptions.map(c => (
            <option key={c.id} value={c.id}>{c.nombre}</option>
          ))}
        </select>
      )}
      {onFinalizar && (
        <button onClick={onFinalizar} className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white py-3 rounded-xl hover:shadow-lg hover:shadow-emerald-500/25 text-sm font-medium transition cursor-pointer no-light-override">
          <i className="fas fa-file-invoice mr-2"></i>Finalizar Venta
        </button>
      )}
    </div>
  );
}

export default Carrito;
