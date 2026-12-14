import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../components/Toast';

function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password.trim()) { setError('Todos los campos son obligatorios'); return; }
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { username, password });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      toast.success(`Bienvenido ${res.data.user.nombre}`);
      navigate(`/dashboard-${res.data.user.rol}`);
    } catch (err) {
      const msg = err.response?.data?.error || 'Error al iniciar sesión';
      setError(msg);
      toast.error(msg);
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-[#020617]">
      <div className="max-w-md w-full space-y-8">
        {/* Card glass */}
        <div className="glass-panel-glow p-10 rounded-2xl">
          <div className="text-center">
            <div className="p-3 bg-gradient-to-tr from-purple-600 to-indigo-600 text-white rounded-2xl inline-block mb-4">
              <i className="fas fa-store text-3xl"></i>
            </div>
            <h2 className="text-3xl font-display font-bold text-white">Bienvenido</h2>
            <p className="mt-2 text-slate-400 text-sm">Inicia sesión en tu cuenta</p>
          </div>
          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-wider mb-2">Usuario o Email</label>
                <div className="relative">
                  <i className="fas fa-user absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm"></i>
                  <input type="text" value={username} onChange={e => setUsername(e.target.value)} required className="w-full pl-10 pr-3 py-2 bg-slate-950/80 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none" placeholder="usuario@ejemplo.com" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-wider mb-2">Contraseña</label>
                <div className="relative">
                  <i className="fas fa-lock absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm"></i>
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} required className="w-full pl-10 pr-3 py-2 bg-slate-950/80 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none" placeholder="••••••••" />
                </div>
              </div>
            </div>
            {error && <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3 rounded-xl text-xs">{error}</div>}
            <div className="flex items-center justify-end">
              <Link to="/recuperar-password" className="text-xs text-purple-400 hover:text-purple-300 font-medium">¿Olvidaste tu contraseña?</Link>
            </div>
            <div>
              <button type="submit" disabled={loading} className="w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-xl text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:shadow-lg hover:shadow-purple-500/25 focus:outline-none transition disabled:opacity-50 cursor-pointer no-light-override">
                {loading ? <><i className="fas fa-spinner fa-spin mr-2"></i>Ingresando...</> : <><i className="fas fa-sign-in-alt mr-2"></i>Iniciar Sesión</>}
              </button>
            </div>
            <div className="text-center">
              <p className="text-xs text-slate-400">
                ¿No tienes una cuenta?
                <Link to="/register" className="font-medium text-purple-400 hover:text-purple-300 ml-1">Regístrate aquí</Link>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Login;
