import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Boxes, Sparkles, Globe2, Users2, TrendingUp, X, Lock, Sun, Moon } from 'lucide-react';
import api from '../services/api';
import { useTheme } from '../components/ThemeProvider';
import { useToast } from '../components/Toast';
import LoadingSpinner from '../components/LoadingSpinner';
import ParallaxBackground from '../components/ParallaxBackground';
import ThreeDCarousel from '../components/ThreeDCarousel';
import { CORE_STATS } from '../data';

function Home() {
  const [productos, setProductos] = useState([]);
  const [promociones, setPromociones] = useState([]);
  const [loading, setLoading] = useState(true);
  const { dark, toggle: toggleDark } = useTheme();
  const toast = useToast();
  const user = JSON.parse(localStorage.getItem('user'));
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showcaseMode, setShowcaseMode] = useState('3d');
  const [currentStatNums, setCurrentStatNums] = useState(CORE_STATS.map(() => 0));
  const heroRef = useRef(null);
  const productsRef = useRef(null);
  const promosRef = useRef(null);
  const [carrito, setCarrito] = useState(() => {
    try { return JSON.parse(localStorage.getItem('carrito_cliente')) || []; }
    catch { return []; }
  });

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get('/productos'),
      api.get('/promociones/activas')
    ]).then(([pRes, promRes]) => {
      setProductos(pRes.data);
      setPromociones(promRes.data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    localStorage.setItem('carrito_cliente', JSON.stringify(carrito));
  }, [carrito]);

  const agregarAlCarrito = (p) => {
    if (!user || user.rol !== 'cliente') {
      toast.info('Inicia sesión como cliente para usar el carrito');
      return;
    }
    if (p.stock != null && p.stock <= 0) { toast.warning('Producto sin stock'); return; }
    const existente = carrito.find(item => item.id === p.id);
    if (existente) {
      if (p.stock != null && existente.cantidad >= p.stock) { toast.warning(`Stock máximo: ${p.stock}`); return; }
      existente.cantidad += 1;
      setCarrito([...carrito]);
    } else {
      setCarrito([...carrito, { id: p.id, nombre: p.nombre || p.name, precio: Number(p.precio || 0), cantidad: 1 }]);
    }
    toast.success(`${p.nombre || p.name} agregado al carrito`);
  };

  useEffect(() => {
    const handleScroll = () => {
      const scrollPos = window.scrollY + window.innerHeight * 0.75;
      const heroInView = heroRef.current ? scrollPos > heroRef.current.offsetTop : false;
      if (heroInView) {
        CORE_STATS.forEach((stat, idx) => {
          let current = 0;
          const end = stat.targetNumber;
          const increment = Math.ceil(end / 40);
          const timer = setInterval(() => {
            current += increment;
            if (current >= end) { current = end; clearInterval(timer); }
            setCurrentStatNums(prev => { const copy = [...prev]; copy[idx] = current; return copy; });
          }, 25);
        });
        window.removeEventListener('scroll', handleScroll);
      }
    };
    window.addEventListener('scroll', handleScroll);
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (elementRef) => {
    if (elementRef && elementRef.current) {
      elementRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const colores = { purple: 'from-purple-600 to-indigo-600', pink: 'from-pink-500 to-rose-500', blue: 'from-blue-600 to-cyan-500', green: 'from-emerald-600 to-teal-500', orange: 'from-orange-500 to-red-500', red: 'from-rose-600 to-red-700' };

  const isCliente = user && user.rol === 'cliente';

  if (loading) return <LoadingSpinner text="Cargando..." />;

  return (
    <div className="relative min-h-screen text-slate-100 selection:bg-purple-500/30 selection:text-white pb-0 overflow-x-hidden">
      <ParallaxBackground />

      {/* Floating Header */}
      <header className="sticky top-0 w-full z-50 transition bg-slate-950/30 backdrop-blur-xl border-b border-white/10 shadow-lg shadow-black/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          <div className="flex items-center gap-2.5 cursor-pointer group" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div className="p-2 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-900/10">
              <Boxes size={18} />
            </div>
            <div>
              <span className="font-display font-bold text-base md:text-lg text-white tracking-tight">Comercializadora XYZ</span>
              <span className="text-[9px] font-mono tracking-widest text-slate-500 block uppercase">Consumo Masivo Global</span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
            <button onClick={() => scrollToSection(productsRef)} className="hover:text-white transition cursor-pointer">Productos</button>
            <button onClick={() => scrollToSection(promosRef)} className="hover:text-white transition cursor-pointer">Promociones</button>
          </nav>

          <div className="flex items-center gap-3">
            <button onClick={toggleDark} className="p-2 border border-purple-500/30 rounded-xl bg-purple-950/20 text-purple-300 hover:bg-purple-500 hover:text-white transition flex items-center justify-center shadow-md shadow-purple-950/10 cursor-pointer" title={dark ? 'Modo Claro' : 'Modo Oscuro'}>
              {dark ? <Moon size={13} /> : <Sun size={13} />}
            </button>
            {user && user.rol === 'cliente' && carrito.length > 0 && (
              <Link to="/dashboard-cliente" className="relative text-slate-400 hover:text-white p-2" title="Ver carrito">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>
                <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">{carrito.reduce((s, i) => s + i.cantidad, 0)}</span>
              </Link>
            )}
            {user ? (
              <Link to={`/dashboard-${user.rol}`} className="px-4 py-2 border border-purple-500/30 rounded-xl bg-purple-950/20 text-purple-300 text-xs font-mono uppercase tracking-widest hover:bg-purple-500 hover:text-white transition flex items-center gap-1.5 shadow-md shadow-purple-950/10">
                <Lock size={11} />
                Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="px-4 py-2 text-purple-400 border border-purple-500/30 rounded-xl hover:bg-purple-600/10 transition text-sm font-medium">
                  Ingresar
                </Link>
                <Link to="/register" className="px-5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm font-medium hover:shadow-lg hover:shadow-purple-500/25 transition no-light-override">
                  Registrarse
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="z-10 relative space-y-12 md:space-y-24 scroll-smooth">
        {/* Hero */}
        <div ref={heroRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 md:pt-16 pb-6 relative">
          <div className="glass-panel-glow border border-white/10 rounded-2xl md:rounded-3xl p-6 sm:p-10 md:p-16 text-center overflow-hidden relative shadow-[0_20px_50px_rgba(30,12,64,0.15)] flex flex-col items-center justify-center min-h-[380px] md:min-h-[440px]">
            <div className="absolute inset-0 bg-gradient-to-tr from-purple-800/10 via-indigo-900/10 to-teal-500/10 opacity-70 pointer-events-none" />
            <div className="max-w-3xl space-y-4 md:space-y-6 z-10 flex flex-col items-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono uppercase tracking-widest text-purple-300 bg-purple-950/40 border border-purple-500/30 rounded-full">
                <Sparkles size={11} className="text-purple-400" />
                Líder en Distribución Multicanal
              </span>
              <h1 className="font-display font-extrabold text-3xl sm:text-4xl md:text-6xl text-white tracking-tight text-glow leading-none">
                Bienvenido a{' '}
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-purple-200">
                  Comercializadora XYZ
                </span>
              </h1>
              <p className="text-slate-300 text-sm sm:text-base md:text-lg tracking-wide max-w-2xl mx-auto font-light leading-relaxed">
                Los mejores productos de consumo al mejor precio, con la calidad que mereces.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
                <button onClick={() => { setShowcaseMode('3d'); scrollToSection(productsRef); }} className="px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs rounded-xl tracking-wider uppercase active:scale-95 transition-all cursor-pointer shadow-lg shadow-purple-950/20 no-light-override">
                  Explorar Catálogo 3D
                </button>
                <button onClick={() => { setShowcaseMode('grid'); scrollToSection(productsRef); }} className="px-6 py-3 bg-white/5 hover:bg-white/10 text-slate-300 border border-white/5 rounded-xl font-semibold text-xs tracking-wider uppercase active:scale-95 transition-all cursor-pointer">
                  Catálogo Plano (2D)
                </button>
              </div>
            </div>
            <div className="absolute top-1/4 left-1/3 w-56 h-56 bg-purple-500/20 rounded-full filter blur-[80px]" />
            <div className="absolute bottom-1/4 right-1/4 w-44 h-44 bg-cyan-400/10 rounded-full filter blur-[70px]" />
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-12 max-w-5xl mx-auto">
            {CORE_STATS.map((stat, idx) => {
              const currentNum = currentStatNums[idx];
              let displayVal = stat.value;
              if (idx === 0) displayVal = `${(currentNum / 1000000).toFixed(1)}M+`;
              else if (idx === 1) displayVal = `${currentNum}+`;
              else if (idx === 2) displayVal = `${currentNum}%`;
              return (
                <div key={stat.label} className="glass-panel border-white/[0.04] p-5 rounded-2xl flex flex-col justify-between overflow-hidden relative group hover:border-purple-500/20 transition-all duration-300">
                  <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent transform -skew-x-12 opacity-80" />
                  <div className="flex justify-between items-start">
                    <span className="text-slate-400 text-xs tracking-wide font-sans">{stat.label}</span>
                    <div className="p-1.5 rounded-lg text-xs font-mono bg-purple-500/10 text-purple-400">
                      {stat.accent === 'cyan' ? <Globe2 size={13} /> : stat.accent === 'purple' ? <Users2 size={13} /> : <TrendingUp size={13} />}
                    </div>
                  </div>
                  <div className="mt-3">
                    <span className="text-3xl md:text-4xl font-display font-extrabold tracking-tight text-white block">{displayVal}</span>
                    <span className="text-[11px] text-slate-500 mt-1 block max-w-xs leading-normal">{stat.subtext}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3D Showcase */}
        <div ref={productsRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 relative scroll-mt-20">
          <div className="text-center space-y-3 mb-4 max-w-2xl mx-auto">
            <h2 className="font-display font-bold text-3xl md:text-4xl text-white tracking-tight">Vitrina de Productos</h2>
            <p className="text-slate-400 text-xs sm:text-base font-light leading-relaxed">
              Descubra nuestros productos a través del carrusel tridimensional interactivo.
            </p>
          </div>
          <ThreeDCarousel
            products={productos}
            onSelectProduct={setSelectedProduct}
            onAddToCart={agregarAlCarrito}
            isCliente={isCliente}
            initialViewMode={showcaseMode}
          />
        </div>

        {/* Promociones section */}
        <div ref={promosRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 scroll-mt-20">
          <div className="text-center space-y-3 mb-8 max-w-2xl mx-auto">
            <h2 className="font-display font-bold text-3xl md:text-4xl text-white tracking-tight">Promociones Especiales</h2>
            <p className="text-slate-400 text-xs sm:text-base font-light leading-relaxed">Ofertas exclusivas para nuestros clientes</p>
          </div>
          {promociones.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-slate-400">No hay promociones activas en este momento</p>
              <Link to="/register" className="text-purple-400 font-semibold mt-2 inline-block text-sm">Regístrate para recibir notificaciones →</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {promociones.map(promo => {
                const badgeText = promo.tipo === 'porcentaje' ? `${promo.valor}% OFF` : promo.tipo === 'fijo' ? `Bs. ${promo.valor} OFF` : promo.tipo === '2x1' ? '2x1' : promo.tipo?.toUpperCase() || 'OFERTA';
                const gradientClass = colores[promo.color] || colores.purple;
                return (
                  <div key={promo.id} className="glass-panel-glow rounded-xl overflow-hidden card-hover flex flex-col">
                    <div className={`bg-gradient-to-r ${gradientClass} p-6 text-white no-light-override`}>
                      <div className="flex items-center justify-between">
                        <i className={`${promo.icono || 'fas fa-gift'} text-4xl`}></i>
                        <span className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-semibold">{badgeText}</span>
                      </div>
                      <h3 className="text-2xl font-bold mt-4">{promo.titulo}</h3>
                    </div>
                    <div className="p-6 flex-1 flex flex-col">
                      <p className="text-slate-300 mb-4 text-sm">{promo.descripcion}</p>
                      {promo.fecha_fin && <p className="text-xs text-slate-500 mb-4"><i className="fas fa-calendar-alt mr-2"></i>Válido hasta: {new Date(promo.fecha_fin).toLocaleDateString()}</p>}
                      <button onClick={() => scrollToSection(productsRef)} className={`inline-block w-full text-center bg-gradient-to-r ${gradientClass} text-white px-4 py-2 rounded-xl hover:shadow-lg transition mt-auto cursor-pointer no-light-override`}>
                        Ver productos <i className="fas fa-arrow-right ml-1"></i>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 py-10 z-10 relative text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6 text-left">
            <div>
              <h4 className="font-semibold text-white mb-3">Comercializadora XYZ</h4>
              <p className="text-slate-500 leading-relaxed">Comprometidos con la calidad y el mejor servicio.</p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3">Contacto</h4>
              <p className="text-slate-500">+591 12345678</p>
              <p className="text-slate-500">info@comercializadoraxyz.com</p>
              <p className="text-slate-500">La Paz, Bolivia</p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3">Síguenos</h4>
              <div className="flex space-x-4">
                <a href="#" className="text-slate-500 hover:text-purple-400 transition"><i className="fab fa-facebook text-xl"></i></a>
                <a href="#" className="text-slate-500 hover:text-purple-400 transition"><i className="fab fa-instagram text-xl"></i></a>
                <a href="#" className="text-slate-500 hover:text-purple-400 transition"><i className="fab fa-whatsapp text-xl"></i></a>
              </div>
            </div>
          </div>
          <div className="border-t border-white/5 pt-6">
            <p>&copy; 2026 Comercializadora XYZ S.A. Todos los derechos reservados.</p>
          </div>
        </div>
      </footer>

      {/* Product detail overlay */}
      <AnimatePresence>
        {selectedProduct && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-slate-950/80 backdrop-blur-lg z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="glass-panel border-white/20 w-full max-w-lg rounded-2xl p-6 bg-slate-950/90 relative">
              <button onClick={() => setSelectedProduct(null)} className="absolute right-4 top-4 p-1 rounded-full bg-white/5 text-slate-400 hover:text-white cursor-pointer"><X size={16} /></button>
              <div className="space-y-4">
                <span className="text-xs uppercase font-mono tracking-widest text-slate-400 bg-slate-900 px-2 py-0.5 rounded">{selectedProduct.categoria || selectedProduct.category}</span>
                <h3 className="font-display font-bold text-xl text-white">{selectedProduct.nombre || selectedProduct.name}</h3>

                {selectedProduct.descripcion && (
                  <p className="text-slate-300 text-xs leading-relaxed">{selectedProduct.descripcion}</p>
                )}

                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/5">
                  <div className="bg-slate-950/60 border border-white/5 rounded-xl p-3 text-center">
                    <span className="text-[10px] font-mono text-slate-500 uppercase block">Precio</span>
                    <span className="text-2xl font-display font-bold text-purple-400">Bs. {Number(selectedProduct.precio || 0).toFixed(2)}</span>
                  </div>
                  <div className="bg-slate-950/60 border border-white/5 rounded-xl p-3 text-center">
                    <span className="text-[10px] font-mono text-slate-500 uppercase block">Stock</span>
                    <span className={`text-2xl font-display font-bold ${(selectedProduct.stock || 0) > 10 ? 'text-emerald-400' : (selectedProduct.stock || 0) > 0 ? 'text-amber-400' : 'text-rose-400'}`}>
                      {selectedProduct.stock != null ? `${selectedProduct.stock} uds` : 'N/A'}
                    </span>
                  </div>
                </div>

                {selectedProduct.codigo && (
                  <p className="text-xs text-slate-500 font-mono">Código: {selectedProduct.codigo}</p>
                )}

                <div className="pt-4 flex justify-end gap-3">
                  {isCliente && (selectedProduct.stock || 0) > 0 && (
                    <button onClick={() => { agregarAlCarrito(selectedProduct); setSelectedProduct(null); }} className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-xl font-mono text-xs font-bold uppercase tracking-wider text-white no-light-override flex items-center gap-2">
                      <i className="fas fa-cart-plus"></i> Agregar al Carrito
                    </button>
                  )}
                  <button onClick={() => setSelectedProduct(null)} className="px-5 py-2 bg-white/5 hover:bg-white/10 rounded-xl font-mono text-xs text-slate-300">
                    Cerrar
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default Home;
