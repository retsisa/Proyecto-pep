import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../components/Toast';

function Register() {
  const [form, setForm] = useState({ fullname: '', email: '', phone: '', password: '', confirm_password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.fullname.trim() || !form.email.trim() || !form.password.trim()) { setError('Todos los campos obligatorios'); return; }
    if (form.password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres'); return; }
    if (form.password !== form.confirm_password) { setError('Las contraseñas no coinciden'); return; }
    if (!/\S+@\S+\.\S+/.test(form.email)) { setError('Email inválido'); return; }
    setLoading(true);
    try {
      await api.post('/auth/register', { nombre: form.fullname, email: form.email, telefono: form.phone, password: form.password });
      toast.success('Registro exitoso! Ahora puedes iniciar sesión.');
      navigate('/login');
    } catch (err) {
      const msg = err.response?.data?.error || 'Error al registrarse';
      setError(msg);
      toast.error(msg);
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-[#020617]">
      <div className="max-w-md w-full space-y-8">
        <div className="glass-panel-glow p-10 rounded-2xl">
          <div className="text-center">
            <div className="p-3 bg-gradient-to-tr from-purple-600 to-indigo-600 text-white rounded-2xl inline-block mb-4">
              <i className="fas fa-user-plus text-3xl"></i>
            </div>
            <h2 className="text-3xl font-display font-bold text-white">Crear Cuenta</h2>
            <p className="mt-2 text-slate-400 text-sm">Regístrate para comenzar a comprar</p>
          </div>
          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-wider mb-2">Nombre Completo</label>
                <div className="relative">
                  <i className="fas fa-user absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm"></i>
                  <input type="text" name="fullname" value={form.fullname} onChange={handleChange} required className="w-full pl-10 pr-3 py-2 bg-slate-950/80 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none" placeholder="Juan Pérez" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-wider mb-2">Correo Electrónico</label>
                <div className="relative">
                  <i className="fas fa-envelope absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm"></i>
                  <input type="email" name="email" value={form.email} onChange={handleChange} required className="w-full pl-10 pr-3 py-2 bg-slate-950/80 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none" placeholder="juan@ejemplo.com" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-wider mb-2">Teléfono</label>
                <div className="relative">
                  <i className="fas fa-phone absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm"></i>
                  <input type="tel" name="phone" value={form.phone} onChange={handleChange} className="w-full pl-10 pr-3 py-2 bg-slate-950/80 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none" placeholder="12345678" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-wider mb-2">Contraseña</label>
                <div className="relative">
                  <i className="fas fa-lock absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm"></i>
                  <input type="password" name="password" value={form.password} onChange={handleChange} required minLength={6} className="w-full pl-10 pr-3 py-2 bg-slate-950/80 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none" placeholder="••••••••" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-wider mb-2">Confirmar Contraseña</label>
                <div className="relative">
                  <i className="fas fa-check absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm"></i>
                  <input type="password" name="confirm_password" value={form.confirm_password} onChange={handleChange} required className="w-full pl-10 pr-3 py-2 bg-slate-950/80 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none" placeholder="••••••••" />
                </div>
              </div>
            </div>
            {error && <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3 rounded-xl text-xs">{error}</div>}
            <div>
              <button type="submit" disabled={loading} className="w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-xl text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:shadow-lg hover:shadow-purple-500/25 transition disabled:opacity-50 cursor-pointer no-light-override">
                {loading ? <><i className="fas fa-spinner fa-spin mr-2"></i>Registrando...</> : <><i className="fas fa-user-plus mr-2"></i>Registrarse</>}
              </button>
            </div>
            <div className="text-center">
              <p className="text-xs text-slate-400">
                ¿Ya tienes una cuenta?
                <Link to="/login" className="font-medium text-purple-400 hover:text-purple-300 ml-1">Inicia sesión aquí</Link>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Register;
