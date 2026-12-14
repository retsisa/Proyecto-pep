import React from 'react';
import frontendLogger from '../utils/logger';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    
    frontendLogger.error(error.message || 'Error de renderizado en React', {
      stack: error.stack,
      component: errorInfo?.componentStack?.split('\n')?.[1]?.trim() || 'ErrorBoundary',
      type: 'React Error Boundary',
      componentStack: errorInfo?.componentStack || 'No disponible',
    });
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#020617] p-4">
          <div className="glass-panel-glow rounded-2xl p-8 max-w-lg w-full text-center">
            <div className="text-6xl mb-4">⚠️</div>
            <h1 className="text-2xl font-bold text-white mb-2">
              Algo salió mal
            </h1>
            <p className="text-slate-400 mb-6 text-sm">
              Ha ocurrido un error inesperado en la aplicación. Puedes intentar recargar la página.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={this.handleRetry}
                className="px-6 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl hover:shadow-lg hover:shadow-purple-500/25 transition text-sm font-medium cursor-pointer no-light-override"
              >
                <i className="fas fa-redo mr-2"></i>
                Reintentar
              </button>
              <button
                onClick={this.handleReload}
                className="px-6 py-2 border border-white/10 text-slate-300 rounded-xl hover:bg-white/5 transition text-sm cursor-pointer"
              >
                <i className="fas fa-sync-alt mr-2"></i>
                Recargar página
              </button>
            </div>
            <p className="text-[10px] font-mono text-slate-500 mt-6">
              El error ha sido registrado automáticamente para diagnóstico.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
