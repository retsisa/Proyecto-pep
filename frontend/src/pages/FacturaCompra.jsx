import React, { useEffect, useState } from 'react';

function FacturaCompra() {
  const [data, setData] = useState(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('factura_compra_actual');
      setData(raw ? JSON.parse(raw) : null);
    } catch (e) { setData(null); }
  }, []);

  if (!data || !data.productos?.length) {
    return (
      <div className="bg-[#020617] min-h-screen flex items-center justify-center">
        <div className="glass-panel rounded-2xl p-8 text-center max-w-md">
          <p className="text-slate-400 mb-4 text-sm">No hay datos de orden de compra. Abra esta página desde <strong className="text-white">Compras a proveedores</strong> al confirmar una recepción.</p>
          <button onClick={() => window.close()} className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-medium cursor-pointer no-light-override">Cerrar</button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#020617] min-h-screen text-white">
      <div className="container mx-auto px-4 py-8">
        <div className="no-print mb-4 flex justify-end space-x-3">
          <button onClick={() => window.print()} className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-medium cursor-pointer no-light-override"><i className="fas fa-print mr-2"></i>Imprimir</button>
          <button onClick={() => window.close()} className="bg-slate-600 text-white px-4 py-2 rounded-xl text-sm font-medium cursor-pointer no-light-override"><i className="fas fa-times mr-2"></i>Cerrar</button>
        </div>
        <div id="factura-compra" className="glass-panel-glow rounded-2xl p-8 max-w-4xl mx-auto">
          <div className="border-b border-white/10 pb-4 mb-4">
            <div className="flex justify-between">
              <div><h1 className="text-2xl font-display font-bold text-purple-400">ORDEN DE COMPRA</h1></div>
              <div className="text-right"><p className="text-xs text-slate-500">Documento Fiscal</p></div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <p className="text-xs text-slate-500">Proveedor</p>
              <p className="font-semibold text-white">{data.proveedor || '-'}</p>
              <p className="text-slate-400"><strong>NIT:</strong> {data.proveedor_nit || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Factura N°</p>
              <p className="font-bold text-xl text-white">{data.factura_numero || '-'}</p>
              <p className="text-slate-400">{data.fecha || '-'}</p>
            </div>
          </div>
          <table className="w-full border-collapse mb-6">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.02]">
                <th className="px-4 py-2 text-left text-[10px] font-mono text-slate-400 uppercase">Producto</th>
                <th className="px-4 py-2 text-left text-[10px] font-mono text-slate-400 uppercase">Cantidad</th>
                <th className="px-4 py-2 text-left text-[10px] font-mono text-slate-400 uppercase">Costo Unit.</th>
                <th className="px-4 py-2 text-left text-[10px] font-mono text-slate-400 uppercase">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {data.productos.map((p, i) => (
                <tr key={i}>
                  <td className="px-4 py-2 text-slate-300">{p.nombre}</td>
                  <td className="px-4 py-2 text-slate-300">{p.cantidad}</td>
                  <td className="px-4 py-2 text-slate-300">Bs. {Number(p.costo).toFixed(2)}</td>
                  <td className="px-4 py-2 text-slate-300">Bs. {(p.cantidad * p.costo).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-white/[0.02]">
                <td colSpan="3" className="px-4 py-2 text-right font-bold text-white">TOTAL:</td>
                <td className="px-4 py-2 text-right font-bold text-purple-400">Bs. {Number(data.total).toFixed(2)}</td>
              </tr>
            </tfoot>
          </table>
          <div className="border-t border-white/10 pt-4 text-center text-xs text-slate-500">
            <p>Comercializadora XYZ - NIT: 123456789</p>
            <p>Recibido por: {data.recibido_por || '-'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default FacturaCompra;
