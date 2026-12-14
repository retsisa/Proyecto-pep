import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTheme } from './ThemeProvider';

function Navbar() {
  const user = JSON.parse(localStorage.getItem('user'));
  const navigate = useNavigate();
  const { dark, toggle: toggleDark } = useTheme();

  const handleLogout = () => { localStorage.clear(); navigate('/'); };

  return (
    <nav className="sticky top-0 z-50 bg-white/75 dark:bg-slate-950/40 backdrop-blur-xl border-b border-white/10 dark:border-white/10 shadow-sm">
      <div className="container mx-auto px-6 py-4">
        <div className="flex justify-between items-center">
          <Link to="/" className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-tr from-purple-600 to-indigo-600 text-white rounded-xl">
              <i className="fas fa-store text-xl"></i>
            </div>
            <h1 className="text-2xl font-display font-bold bg-gradient-to-r from-purple-400 to-indigo-400 bg-clip-text text-transparent">Comercializadora XYZ</h1>
          </Link>
          <div className="flex items-center space-x-4">
            <button onClick={toggleDark} className="text-slate-400 hover:text-white p-1.5 rounded-lg border border-white/5 cursor-pointer">
              <i className={`fas ${dark ? 'fa-sun text-amber-400' : 'fa-moon'} text-lg`}></i>
            </button>
            {user ? (
              <>
                <Link to={`/dashboard-${user.rol}`} className="text-slate-300 hover:text-white text-sm font-medium transition">
                  <i className="fas fa-tachometer-alt mr-1"></i> Panel
                </Link>
                <span className="text-sm text-slate-400 font-mono">{user.nombre}</span>
                <button onClick={handleLogout} className="text-rose-400 hover:text-rose-300 text-sm transition">
                  <i className="fas fa-sign-out-alt mr-1"></i> Salir
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="px-5 py-2 text-purple-400 border border-purple-500/30 rounded-xl hover:bg-purple-600/10 transition text-sm font-medium">
                  <i className="fas fa-sign-in-alt mr-2"></i>Ingresar
                </Link>
                <Link to="/register" className="px-5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm font-medium hover:shadow-lg hover:shadow-purple-500/25 transition no-light-override">
                  <i className="fas fa-user-plus mr-2"></i>Registrarse
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
