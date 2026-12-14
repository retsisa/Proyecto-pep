import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, ShoppingCart, Play, Pause, Grid, Layers3 } from 'lucide-react';

export default function ThreeDCarousel({ products, onSelectProduct, onAddToCart, isCliente, initialViewMode = '3d' }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlay, setIsAutoPlay] = useState(true);
  const [playSpeed, setPlaySpeed] = useState(4000);
  const [viewMode, setViewMode] = useState(initialViewMode);
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => { setViewMode(initialViewMode); }, [initialViewMode]);

  const numProducts = products.length;
  const angleIncrement = numProducts > 0 ? 360 / numProducts : 90;
  const [carouselRadius, setCarouselRadius] = useState(300);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 640) setCarouselRadius(180);
      else if (window.innerWidth < 1024) setCarouselRadius(240);
      else setCarouselRadius(320);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (isAutoPlay && viewMode === '3d' && numProducts > 0) {
      timerRef.current = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % numProducts);
      }, playSpeed);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isAutoPlay, playSpeed, numProducts, viewMode]);

  const handlePrev = () => { setIsAutoPlay(false); setCurrentIndex((prev) => (prev - 1 + numProducts) % numProducts); };
  const handleNext = () => { setIsAutoPlay(false); setCurrentIndex((prev) => (prev + 1) % numProducts); };

  const handleCardClick = (index, product) => {
    if (viewMode === '3d') {
      if (index === currentIndex && onSelectProduct) onSelectProduct(product);
      else { setCurrentIndex(index); setIsAutoPlay(false); }
    } else {
      if (onSelectProduct) onSelectProduct(product);
    }
  };

  const containerRotationY = numProducts > 0 ? -currentIndex * angleIncrement : 0;

  // Normalize product: API uses nombre/categoria/precio/stock/imagen
  const getName = (p) => p.nombre || p.name || 'Sin nombre';
  const getCategory = (p) => p.categoria || p.category || '';
  const getImage = (p) => p.imagen || p.image || 'https://via.placeholder.com/200';
  const getPrice = (p) => p.precio != null ? Number(p.precio) : (p.bulkUnitPriceUsd || 0);
  const getStock = (p) => p.stock != null ? Number(p.stock) : 0;
  const getDescription = (p) => p.descripcion || p.description || '';

  if (!products || products.length === 0) {
    return (
      <div className="w-full py-16 text-center">
        <div className="glass-panel rounded-2xl p-12 max-w-lg mx-auto">
          <i className="fas fa-box-open text-5xl text-slate-600 mb-4 block"></i>
          <p className="text-slate-400 text-lg">No hay productos disponibles</p>
          <p className="text-slate-500 text-sm mt-2">El administrador aún no ha registrado productos en el catálogo.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full relative py-12 md:py-16">
      <div className="flex flex-col sm:flex-row justify-between items-center mb-10 gap-4 px-4 max-w-5xl mx-auto z-20 relative">
        <div className="text-left">
          <h3 className="font-display text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
            Catálogo de Productos Destacados
          </h3>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            {viewMode === '3d'
              ? 'Navega en el cilindro 3D o selecciona una tarjeta para ver detalles'
              : `Mostrando ${products.length} productos — Vista de cuadrícula`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 bg-slate-900/60 border border-white/5 p-1.5 rounded-xl backdrop-blur-md">
          <button onClick={() => setViewMode('3d')} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${viewMode === '3d' ? 'bg-purple-600/80 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
            <Layers3 size={14} /><span className="hidden xs:inline">Espacio 3D</span>
          </button>
          <button onClick={() => setViewMode('grid')} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${viewMode === 'grid' ? 'bg-purple-600/80 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
            <Grid size={14} /><span className="hidden xs:inline">Malla Plana</span>
          </button>
          {viewMode === '3d' && (
            <>
              <div className="w-px h-6 bg-slate-800" />
              <button onClick={() => setIsAutoPlay(!isAutoPlay)} className={`p-1.5 rounded-lg transition ${isAutoPlay ? 'text-teal-400 hover:bg-teal-500/10' : 'text-slate-400 hover:text-white'}`}>
                {isAutoPlay ? <Pause size={15} /> : <Play size={15} />}
              </button>
              <select value={playSpeed} onChange={(e) => setPlaySpeed(Number(e.target.value))} className="bg-slate-950/80 text-slate-300 text-xs font-medium px-2 py-1 rounded-md border border-white/5 focus:outline-none focus:border-purple-500">
                <option value={6000}>Giro Lento (6s)</option>
                <option value={4000}>Giro Medio (4s)</option>
                <option value={2000}>Giro Rápido (2s)</option>
              </select>
            </>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {viewMode === '3d' ? (
          <motion.div key="3d-carousel" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.5 }} className="w-full flex flex-col items-center justify-center min-h-[460px] md:min-h-[520px] relative overflow-visible select-none py-4">
            <div className="perspective-container w-full max-w-md md:max-w-xl aspect-[4/3] flex items-center justify-center relative overflow-visible">
              <div className="w-[190px] h-[310px] sm:w-[240px] sm:h-[360px] preserve-3d transition-transform duration-1000 ease-[cubic-bezier(0.2,0.8,0.2,1)] relative" style={{ transform: `translateZ(-${carouselRadius}px) rotateY(${containerRotationY}deg)` }}>
                {products.map((product, index) => {
                  const cardAngle = index * angleIncrement;
                  const isActive = index === currentIndex;
                  const isHovered = hoveredIndex === index;
                  const stock = getStock(product);
                  const imgSrc = getImage(product);
                  return (
                    <div key={product.id || index} className="absolute inset-0 w-full h-full cursor-pointer transition-all duration-500" style={{ transform: `rotateY(${cardAngle}deg) translateZ(${carouselRadius}px)`, transformStyle: 'preserve-3d', opacity: isActive ? 1 : 0.45, zIndex: isActive ? 10 : 2 }}
                      onClick={() => handleCardClick(index, product)}
                      onMouseEnter={() => setHoveredIndex(index)}
                      onMouseLeave={() => setHoveredIndex(null)}>
                      <div className={`w-full h-full rounded-[32px] p-4 md:p-5 flex flex-col justify-between transition-all duration-300 relative overflow-hidden ${isActive ? 'glass-panel-glow border-white/45 shadow-[0_25px_60px_rgba(255,255,255,0.08)]' : 'glass-panel border-white/10 hover:border-white/25 hover:bg-white/[0.08]'}`}>
                        {isActive && <div className="absolute top-0 -left-full w-1/2 h-full bg-gradient-to-r from-transparent via-white/10 to-transparent transform skew-x-12" style={{ animation: 'shimmer 3s infinite ease-out' }} />}
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 bg-slate-950/60 px-2 py-0.5 rounded border border-white/5">{getCategory(product)}</span>
                          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${stock > 10 ? 'bg-emerald-500/10 text-emerald-400' : stock > 0 ? 'bg-amber-500/10 text-amber-400' : 'bg-rose-500/10 text-rose-400'}`}>
                            {stock > 0 ? `${stock} uds` : 'Agotado'}
                          </span>
                        </div>
                        <div className="relative flex-1 flex items-center justify-center my-3 relative group">
                          <div className={`absolute w-28 h-28 rounded-full filter blur-xl transition-opacity duration-500 opacity-60 ${index % 4 === 0 ? 'bg-yellow-500/20' : index % 4 === 1 ? 'bg-orange-600/20' : index % 4 === 2 ? 'bg-cyan-500/20' : 'bg-green-500/20'}`} />
                          <motion.img
                            src={imgSrc}
                            alt={getName(product)}
                            className="max-h-[140px] sm:max-h-[185px] object-contain select-none transition-transform duration-500 filter drop-shadow-[0_10px_20px_rgba(0,0,0,0.6)]"
                            animate={isActive ? { y: [0, -6, 0] } : {}}
                            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                            onError={(e) => { e.target.src = 'https://via.placeholder.com/200'; }}
                          />
                        </div>
                        <div className="text-center">
                          <h4 className="font-display font-semibold text-sm sm:text-base text-white tracking-wide truncate">{getName(product)}</h4>
                          <p className={`text-purple-400 font-bold text-sm mt-1 ${isActive ? 'opacity-100' : 'opacity-80'}`}>Bs. {getPrice(product).toFixed(2)}</p>
                          <p className={`text-slate-500 text-xs ${isActive ? 'opacity-100' : 'opacity-70'}`}>Stock: {stock} unidades</p>
                          {isCliente && onAddToCart && stock > 0 ? (
                            <button onClick={(e) => { e.stopPropagation(); onAddToCart(product); }}
                              className="w-full mt-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold tracking-wide transition-all duration-300 shadow-lg shadow-emerald-900/20 no-light-override flex items-center justify-center gap-1.5">
                              <ShoppingCart size={13} /> Agregar al Carrito
                            </button>
                          ) : (
                            <button onClick={(e) => { e.stopPropagation(); onSelectProduct && onSelectProduct(product); }}
                              className={`w-full mt-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all duration-300 ${isActive ? 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-900/20 border border-white/10' : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5'}`}>
                              Ver Detalles
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center gap-6 mt-6 z-20 relative">
              <button onClick={handlePrev} className="w-10 h-10 rounded-full flex items-center justify-center glass-pill border border-white/10 hover:border-purple-500/30 text-slate-300 hover:text-white cursor-pointer active:scale-95 transition"><ChevronLeft size={20} /></button>
              <div className="flex gap-1.5">
                {products.map((_, index) => (
                  <button key={index} onClick={() => { setCurrentIndex(index); setIsAutoPlay(false); }}
                    className={`h-2 rounded-full cursor-pointer transition-all duration-500 ${index === currentIndex ? 'w-8 bg-purple-500' : 'w-2 bg-slate-700 hover:bg-slate-600'}`} />
                ))}
              </div>
              <button onClick={handleNext} className="w-10 h-10 rounded-full flex items-center justify-center glass-pill border border-white/10 hover:border-purple-500/30 text-slate-300 hover:text-white cursor-pointer active:scale-95 transition"><ChevronRight size={20} /></button>
            </div>
          </motion.div>
        ) : (
          <motion.div key="grid-view" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.4 }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto px-4">
            {products.map((product) => {
              const stock = getStock(product);
              const imgSrc = getImage(product);
              return (
                <div key={product.id} onClick={() => onSelectProduct && onSelectProduct(product)} className="glass-panel hover:glass-panel-glow border border-white/10 p-5 rounded-2xl flex flex-col justify-between transition-all duration-300 group cursor-pointer hover:-translate-y-1.5">
                  <div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 bg-slate-950/60 px-2 py-0.5 rounded border border-white/5">{getCategory(product)}</span>
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${stock > 10 ? 'bg-emerald-500/10 text-emerald-400' : stock > 0 ? 'bg-amber-500/10 text-amber-400' : 'bg-rose-500/10 text-rose-400'}`}>
                        {stock > 0 ? `${stock} uds` : 'Agotado'}
                      </span>
                    </div>
                    <div className="relative flex items-center justify-center my-6 h-36">
                      <div className="absolute w-20 h-20 rounded-full bg-purple-500/10 filter blur-lg opacity-40 group-hover:bg-purple-500/20 transition-all" />
                      <img src={imgSrc} alt={getName(product)} className="max-h-28 object-contain transition-transform duration-500 group-hover:scale-105" onError={(e) => { e.target.src = 'https://via.placeholder.com/200'; }} />
                    </div>
                  </div>
                  <div>
                    <h4 className="font-display font-semibold text-lg text-white leading-snug group-hover:text-purple-300 transition-colors">{getName(product)}</h4>
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/5">
                      <span className="text-purple-400 font-bold text-lg">Bs. {getPrice(product).toFixed(2)}</span>
                      <span className="text-xs text-slate-500">Stock: {stock}</span>
                    </div>
                    {isCliente && onAddToCart && stock > 0 ? (
                      <button onClick={(e) => { e.stopPropagation(); onAddToCart(product); }}
                        className="w-full mt-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition no-light-override flex items-center justify-center gap-1.5">
                        <ShoppingCart size={13} /> Agregar al Carrito
                      </button>
                    ) : (
                      <button onClick={(e) => { e.stopPropagation(); onSelectProduct && onSelectProduct(product); }}
                        className="w-full mt-3 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-lg text-xs font-semibold transition no-light-override">
                        Ver Detalles
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
