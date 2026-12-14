import React from 'react';

function ProductoCard({ producto, onComprar }) {
  return (
    <div className="glass-panel rounded-xl overflow-hidden card-hover">
      <img src={producto.imagen || 'https://via.placeholder.com/200'} className="product-image-card" alt={producto.nombre}
        onError={(e) => e.target.src = 'https://via.placeholder.com/200'} />
      <div className="p-6">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-bold text-white">{producto.nombre}</h3>
          <span className="text-[10px] font-mono bg-purple-500/10 text-purple-400 px-2 py-1 rounded-lg uppercase">{producto.categoria}</span>
        </div>
        <p className="text-2xl font-bold text-purple-400 mb-2">Bs. {producto.precio}</p>
        <p className="text-xs text-slate-400 mb-4">Stock: {producto.stock} unidades</p>
        {onComprar && (
          <button onClick={() => onComprar(producto)} className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-2 rounded-xl hover:shadow-lg hover:shadow-purple-500/25 transition text-sm font-medium cursor-pointer no-light-override">
            <i className="fas fa-shopping-cart mr-2"></i>Comprar
          </button>
        )}
      </div>
    </div>
  );
}

export default ProductoCard;
