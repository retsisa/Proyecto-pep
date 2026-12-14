import React, { useState, useEffect, useCallback } from 'react';

const tours = {
  admin: [
    { target: '.stat-card', title: 'Dashboard', content: 'Aquí ves los indicadores clave: ventas, productos, usuarios y alertas de stock.' },
    { target: '.sidebar', title: 'Navegación', content: 'Usa el menú lateral para gestionar productos, usuarios, ventas, reportes y más.' },
    { target: '.stat-card', title: 'Productos', content: 'Crea productos con imágenes, precios y control de stock.' },
    { target: '.stat-card', title: 'Solicitudes', content: 'Revisa y aprueba/rechaza solicitudes de reposición de almacén.' },
  ],
  vendedor: [
    { target: '', title: 'Vender', content: 'Selecciona productos, agrégalos al carrito y finaliza la venta con factura.' },
    { target: '', title: 'Clientes', content: 'Selecciona un cliente para aplicar descuentos por antigüedad automáticos.' },
    { target: '', title: 'Pedidos', content: 'Crea pedidos con seguimiento de estado: pendiente → entregado.' },
  ],
  almacen: [
    { target: '', title: 'Inventario', content: 'Controla el stock, registra movimientos y revisa el kardex.' },
    { target: '', title: 'Solicitudes', content: 'Solicita reposición de productos cuando el stock esté bajo.' },
  ],
  gerente: [
    { target: '', title: 'Dashboard', content: 'Visualiza KPIs, gráficos de ventas y predicciones.' },
    { target: '', title: 'Reportes', content: 'Exporta datos a Excel y PDF para análisis.' },
  ],
  cliente: [
    { target: '', title: 'Perfil', content: 'Revisa tu información, antigüedad y nivel de descuento.' },
    { target: '', title: 'Compras', content: 'Historial de todas tus compras realizadas.' },
  ]
};

export default function TourGuide({ rol, onComplete }) {
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);
  const steps = tours[rol] || tours.admin;

  useEffect(() => {
    const key = `tour_${rol}_completed`;
    if (!localStorage.getItem(key)) {
      setTimeout(() => setVisible(true), 500);
    }
  }, [rol]);

  const finish = useCallback(() => {
    localStorage.setItem(`tour_${rol}_completed`, 'true');
    setVisible(false);
    if (onComplete) onComplete();
  }, [rol, onComplete]);

  const next = () => {
    if (step < steps.length - 1) setStep(s => s + 1);
    else finish();
  };

  const prev = () => { if (step > 0) setStep(s => s - 1); };

  if (!visible) return null;

  const s = steps[step];

  return (
    <>
      <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[9998]" onClick={finish}></div>
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[9999] glass-panel-glow rounded-2xl shadow-2xl p-6 max-w-md w-full mx-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex space-x-1">
            {steps.map((_, i) => (
              <div key={i} className={`w-2 h-2 rounded-full transition-all ${i === step ? 'bg-purple-400 w-4' : 'bg-white/10'}`}></div>
            ))}
          </div>
          <button onClick={finish} className="text-slate-500 hover:text-white text-sm cursor-pointer">Saltar</button>
        </div>
        <div className="mb-6">
          <div className="w-12 h-12 bg-purple-500/10 border border-purple-500/20 rounded-full flex items-center justify-center mb-3">
            <i className="fas fa-compass text-purple-400 text-xl"></i>
          </div>
          <h3 className="text-lg font-bold text-white mb-2">{s.title}</h3>
          <p className="text-slate-400 text-sm leading-relaxed">{s.content}</p>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-[10px] font-mono text-slate-500">Paso {step + 1} de {steps.length}</span>
          <div className="flex space-x-2">
            {step > 0 && <button onClick={prev} className="px-4 py-2 border border-white/10 rounded-xl text-sm text-slate-300 hover:bg-white/5 cursor-pointer">Anterior</button>}
            <button onClick={next} className="px-6 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm hover:shadow-lg hover:shadow-purple-500/25 cursor-pointer no-light-override">
              {step < steps.length - 1 ? 'Siguiente' : '¡Comenzar!'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
