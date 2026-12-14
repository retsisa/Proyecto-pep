import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

function Factura() {
  const [factura, setFactura] = useState(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const data = JSON.parse(localStorage.getItem('venta_actual_factura'));
    if (!data) { alert('No hay datos de factura'); window.close(); return; }
    setFactura(data);
  }, []);

  if (!factura) return null;

  const ultimoNumero = localStorage.getItem('ultimo_numero_factura') || '001-001';
  let [sucursal, numero] = ultimoNumero.split('-');
  let nuevoNumero = parseInt(numero) + 1;
  let nuevoCorrelativo = `${sucursal}-${nuevoNumero.toString().padStart(3, '0')}`;
  localStorage.setItem('ultimo_numero_factura', nuevoCorrelativo);

  let subtotal = factura.productos?.reduce((s, p) => s + ((Number(p.cantidad) || 0) * (Number(p.precio) || 0)), 0) || 0;
  const iva = subtotal * 0.13;
  const total = subtotal + iva;

  const descargarPDF = async () => {
    const { default: html2canvas } = await import('html2canvas');
    const { jsPDF } = window.jspdf;
    const element = document.getElementById('factura-contenido');
    const canvas = await html2canvas(element, { scale: 2 });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    pdf.addImage(imgData, 'PNG', 0, 0, 210, (canvas.height * 210) / canvas.width);
    pdf.save(`factura_${nuevoCorrelativo}.pdf`);
    return pdf;
  };

  const enviarPorEmail = async () => {
    const email = factura.email_cliente;
    if (!email || email === 'No registrado') { alert('El cliente no tiene email registrado para enviar la factura'); return; }
    setSending(true);
    try {
      const { default: html2canvas } = await import('html2canvas');
      const { jsPDF } = window.jspdf;
      const element = document.getElementById('factura-contenido');
      const canvas = await html2canvas(element, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      pdf.addImage(imgData, 'PNG', 0, 0, 210, (canvas.height * 210) / canvas.width);
      const pdfBase64 = pdf.output('datauristring').split(',')[1];
      await api.post('/enviar-factura-email', {
        email_cliente: email,
        asunto: `Factura ${nuevoCorrelativo} - Comercializadora XYZ`,
        cuerpo: `Estimado/a ${factura.cliente_nombre},\n\nAdjuntamos su factura electrónica N° ${nuevoCorrelativo} por un total de Bs. ${total.toFixed(2)}.\n\nGracias por su preferencia.\n\nComercializadora XYZ`,
        pdf_base64: pdfBase64
      });
      alert('Factura enviada exitosamente por email');
    } catch (e) { alert('Error al enviar factura: ' + (e.response?.data?.error || e.message)); }
    setSending(false);
  };

  const codigoBarras = nuevoCorrelativo.replace(/\D/g, '').padStart(12, '0');

  return (
    <div className="bg-[#020617] min-h-screen text-white">
      <div className="container mx-auto px-4 py-8">
        <div className="no-print mb-4 flex flex-wrap justify-end gap-2">
          <button onClick={() => window.print()} className="bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 text-sm font-medium cursor-pointer no-light-override"><i className="fas fa-print mr-2"></i>Imprimir</button>
          <button onClick={descargarPDF} className="bg-rose-600 text-white px-4 py-2 rounded-xl hover:bg-rose-700 text-sm font-medium cursor-pointer no-light-override"><i className="fas fa-file-pdf mr-2"></i>Descargar PDF</button>
          {factura.email_cliente && factura.email_cliente !== 'No registrado' && (
            <button onClick={enviarPorEmail} disabled={sending} className="bg-emerald-600 text-white px-4 py-2 rounded-xl hover:bg-emerald-700 disabled:opacity-50 text-sm font-medium cursor-pointer no-light-override">
              {sending ? <><i className="fas fa-spinner fa-spin mr-2"></i>Enviando...</> : <><i className="fas fa-envelope mr-2"></i>Enviar por Email</>}
            </button>
          )}
          <button onClick={() => window.close()} className="bg-slate-600 text-white px-4 py-2 rounded-xl hover:bg-slate-700 text-sm font-medium cursor-pointer no-light-override"><i className="fas fa-times mr-2"></i>Cerrar</button>
        </div>

        <div id="factura-contenido" className="glass-panel-glow rounded-2xl p-8 max-w-4xl mx-auto">
          <div className="border-b border-white/10 pb-4 mb-4">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-2xl font-display font-bold text-purple-400">Comercializadora XYZ</h1>
                <p className="text-sm text-slate-400 mt-1">
                  <strong>NIT:</strong> 123456789<br />
                  <strong>Dirección:</strong> Av. 16 de Julio #1234, La Paz - Bolivia<br />
                  <strong>Teléfono:</strong> (591) 2-1234567
                </p>
              </div>
              <div className="text-right">
                <div className="bg-slate-950/80 border border-white/10 p-3 rounded-xl">
                  <p className="text-xs text-slate-500">Número de Factura</p>
                  <p className="text-2xl font-display font-bold text-purple-400">{nuevoCorrelativo}</p>
                  <p className="text-xs text-slate-500 mt-1">Código de Autorización</p>
                  <p className="text-sm font-mono text-slate-400">ABC-123-XYZ-789</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="border border-white/10 rounded-xl p-3">
              <p className="text-[10px] font-mono text-slate-500 uppercase font-bold">Cliente</p>
              <p className="font-semibold text-white">{factura.cliente_nombre || '-'}</p>
              <p className="text-sm text-slate-400"><strong>NIT/C.I.:</strong> {factura.cliente_nit || '-'}</p>
              {factura.email_cliente && factura.email_cliente !== 'No registrado' && (
                <p className="text-sm text-slate-400"><strong>Email:</strong> {factura.email_cliente}</p>
              )}
            </div>
            <div className="border border-white/10 rounded-xl p-3">
              <p className="text-[10px] font-mono text-slate-500 uppercase font-bold">Factura</p>
              <p className="font-semibold text-white">{factura.fecha || new Date().toLocaleDateString()}</p>
              <p className="text-sm text-slate-400">{factura.hora || new Date().toLocaleTimeString()}</p>
            </div>
          </div>

          <div className="overflow-x-auto mb-6">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.02]">
                  <th className="px-4 py-2 text-left text-[10px] font-mono text-slate-400 uppercase">Cant.</th>
                  <th className="px-4 py-2 text-left text-[10px] font-mono text-slate-400 uppercase">Descripción</th>
                  <th className="px-4 py-2 text-right text-[10px] font-mono text-slate-400 uppercase">Precio Unit.</th>
                  <th className="px-4 py-2 text-right text-[10px] font-mono text-slate-400 uppercase">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {factura.productos?.map((p, i) => (
                  <tr key={i}>
                    <td className="px-4 py-2 text-slate-300">{p.cantidad}</td>
                    <td className="px-4 py-2 text-slate-300">{p.nombre}</td>
                    <td className="px-4 py-2 text-right text-slate-300">Bs. {(Number(p.precio) || 0).toFixed(2)}</td>
                    <td className="px-4 py-2 text-right text-slate-300">Bs. {((Number(p.cantidad) || 0) * (Number(p.precio) || 0)).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-white/[0.02]">
                <tr><td colSpan="3" className="px-4 py-2 text-right font-bold text-slate-400">Subtotal:</td><td className="px-4 py-2 text-right text-slate-200">Bs. {subtotal.toFixed(2)}</td></tr>
                <tr><td colSpan="3" className="px-4 py-2 text-right text-slate-400">IVA (13%):</td><td className="px-4 py-2 text-right text-slate-200">Bs. {iva.toFixed(2)}</td></tr>
                <tr><td colSpan="3" className="px-4 py-2 text-right font-bold text-lg text-white">TOTAL:</td><td className="px-4 py-2 text-right font-bold text-lg text-purple-400">Bs. {total.toFixed(2)}</td></tr>
              </tfoot>
            </table>
          </div>

          {total < 300 && <div className="text-center text-xs text-slate-500 italic mb-4">* Consumo (Art. 42 Ley 843)</div>}

          <div className="border-t border-white/10 pt-4 mt-4">
            <div className="flex justify-between items-center">
              <div className="text-xs text-slate-500">
                <p>★ Factura válida en línea</p>
                <p className="font-mono mt-1">Código de Control: 8A7F3D9C2E1B5H4K</p>
                <p className="mt-1">Fecha de emisión: {new Date().toLocaleString()}</p>
              </div>
              <div className="text-center">
                <div className="w-24 h-24 bg-slate-950/80 border border-white/10 flex items-center justify-center rounded-xl">
                  <i className="fas fa-qrcode text-5xl text-slate-600"></i>
                </div>
              </div>
            </div>
            <div className="flex justify-center mt-4">
              <div className="bg-slate-950/80 border border-white/10 rounded-xl px-4 py-1">
                <div className="flex items-center space-x-1 font-mono text-xs">
                  {codigoBarras.split('').map((d, i) => (
                    <div key={i} className={`w-1 ${d > '5' ? 'bg-white' : 'bg-slate-500'}`} style={{ height: `${12 + parseInt(d) * 4}px` }}></div>
                  ))}
                </div>
                <p className="text-xs text-center text-slate-500 mt-1">{codigoBarras}</p>
              </div>
            </div>
            <div className="text-center text-xs text-slate-500 mt-4">
              <p>Esta factura es de carácter fiscal y respalda la transacción realizada.</p>
              <p>Comercializadora XYZ - Autorización N° SIN 1234567890</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Factura;
