import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../components/Toast';

function RecuperarPassword() {
  const [email, setEmail] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [step, setStep] = useState('solicitar');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const toast = useToast();

  const solicitar = async (e) => {
    e.preventDefault();
    if (!email.trim()) { toast.warning('Ingrese su email'); return; }
    setLoading(true);
    try {
      const res = await api.post('/auth/solicitar-reset', { email });
      setResetToken(res.data.token);
      setStep('reset');
      toast.success('Código de verificación generado');
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    setLoading(false);
  };

  const resetear = async (e) => {
    e.preventDefault();
    if (password.length < 6) { toast.warning('La contraseña debe tener al menos 6 caracteres'); return; }
    if (password !== confirmPassword) { toast.warning('Las contraseñas no coinciden'); return; }
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { email, token: resetToken, password });
      toast.success('Contraseña restablecida exitosamente');
      setEnviado(true);
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    setLoading(false);
  };

  if (enviado) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#020617]">
        <div className="glass-panel-glow p-10 rounded-2xl max-w-md w-full text-center">
          <i className="fas fa-check-circle text-5xl text-emerald-400 mb-4"></i>
          <h2 className="text-2xl font-display font-bold text-white mb-4">Contraseña Restablecida</h2>
          <p className="text-slate-400 text-sm mb-6">Tu contraseña se ha actualizado correctamente.</p>
          <Link to="/login" className="inline-block bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-6 py-3 rounded-xl hover:shadow-lg hover:shadow-purple-500/25 transition text-sm font-medium no-light-override">
            <i className="fas fa-sign-in-alt mr-2"></i>Iniciar Sesión
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 bg-[#020617]">
      <div className="max-w-md w-full">
        <div className="glass-panel-glow p-10 rounded-2xl">
          <div className="text-center mb-8">
            <div className="p-3 bg-gradient-to-tr from-purple-600 to-indigo-600 text-white rounded-2xl inline-block mb-4">
              <i className="fas fa-lock text-3xl"></i>
            </div>
            {step === 'solicitar' ? (
              <>
                <h2 className="text-3xl font-display font-bold text-white">Recuperar Contraseña</h2>
                <p className="mt-2 text-slate-400 text-sm">Ingresa tu email para restablecer tu contraseña</p>
              </>
            ) : (
              <>
                <h2 className="text-3xl font-display font-bold text-white">Nueva Contraseña</h2>
                <p className="mt-2 text-slate-400 text-sm">Ingresa tu nueva contraseña</p>
              </>
            )}
          </div>

          {step === 'solicitar' ? (
            <form onSubmit={solicitar} className="space-y-6">
              <div>
                <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-wider mb-2">Correo Electrónico</label>
                <div className="relative">
                  <i className="fas fa-envelope absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm"></i>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="w-full pl-10 pr-3 py-2 bg-slate-950/80 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none" placeholder="tu@email.com" />
                </div>
              </div>
              <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-3 rounded-xl hover:shadow-lg hover:shadow-purple-500/25 disabled:opacity-50 transition text-sm font-medium cursor-pointer no-light-override">
                {loading ? <><i className="fas fa-spinner fa-spin mr-2"></i>Enviando...</> : <><i className="fas fa-paper-plane mr-2"></i>Enviar Instrucciones</>}
              </button>
              <div className="text-center">
                <Link to="/login" className="text-xs text-purple-400 hover:text-purple-300">Volver al inicio de sesión</Link>
              </div>
            </form>
          ) : (
            <form onSubmit={resetear} className="space-y-6">
              <div>
                <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-wider mb-2">Nueva Contraseña</label>
                <div className="relative">
                  <i className="fas fa-lock absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm"></i>
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} className="w-full pl-10 pr-3 py-2 bg-slate-950/80 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none" placeholder="••••••••" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-wider mb-2">Confirmar Contraseña</label>
                <div className="relative">
                  <i className="fas fa-check absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm"></i>
                  <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required className="w-full pl-10 pr-3 py-2 bg-slate-950/80 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none" placeholder="••••••••" />
                </div>
              </div>
              <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-3 rounded-xl hover:shadow-lg hover:shadow-purple-500/25 disabled:opacity-50 transition text-sm font-medium cursor-pointer no-light-override">
                {loading ? <><i className="fas fa-spinner fa-spin mr-2"></i>Restableciendo...</> : <><i className="fas fa-check mr-2"></i>Restablecer Contraseña</>}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default RecuperarPassword;
