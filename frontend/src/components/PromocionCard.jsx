import React from 'react';

function PromocionCard({ promocion }) {
  const colores = {
    purple: 'from-purple-600 to-indigo-600', pink: 'from-pink-500 to-rose-500',
    blue: 'from-blue-600 to-cyan-500', green: 'from-emerald-600 to-teal-500',
    orange: 'from-orange-500 to-red-500', red: 'from-rose-600 to-red-700'
  };

  const badgeText = promocion.tipo === 'porcentaje' ? `${promocion.valor}% OFF` :
    promocion.tipo === 'fijo' ? `Bs. ${promocion.valor} OFF` :
    promocion.tipo === '2x1' ? '2x1' : promocion.tipo?.toUpperCase() || 'OFERTA';

  const gradientClass = colores[promocion.color] || colores.purple;

  return (
    <div className="glass-panel-glow rounded-xl overflow-hidden card-hover flex flex-col">
      <div className={`bg-gradient-to-r ${gradientClass} p-6 text-white no-light-override`}>
        <div className="flex items-center justify-between">
          <i className={`${promocion.icono || 'fas fa-gift'} text-4xl`}></i>
          <span className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-semibold">
            {badgeText}
          </span>
        </div>
        <h3 className="text-2xl font-bold mt-4">{promocion.titulo}</h3>
      </div>
      <div className="p-6 flex-1 flex flex-col">
        <p className="text-slate-300 mb-4 text-sm">{promocion.descripcion}</p>
        <div className="text-xs text-slate-500 mb-4 space-y-1">
          {promocion.compra_minima > 0 && <p><i className="fas fa-shopping-cart mr-2 w-4"></i>Compra mínima: Bs. {promocion.compra_minima}</p>}
          {promocion.cantidad_minima > 1 && <p><i className="fas fa-boxes mr-2 w-4"></i>Cantidad mínima: {promocion.cantidad_minima} unidades</p>}
          {promocion.fecha_fin && <p><i className="fas fa-calendar-alt mr-2 w-4"></i>Válido hasta: {new Date(promocion.fecha_fin).toLocaleDateString()}</p>}
        </div>
        <div className={`inline-block w-full text-center bg-gradient-to-r ${gradientClass} text-white px-4 py-2 rounded-xl hover:shadow-lg transition mt-auto cursor-pointer no-light-override`}>
          Ver productos <i className="fas fa-arrow-right ml-1"></i>
        </div>
      </div>
    </div>
  );
}

export default PromocionCard;
