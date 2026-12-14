import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { ASSETS } from '../data';

export default function ParallaxBackground() {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [scrollOffset, setScrollOffset] = useState(0);

  const springConfig = { damping: 25, stiffness: 120, mass: 0.8 };
  const mouseX = useSpring(useMotionValue(0), springConfig);
  const mouseY = useSpring(useMotionValue(0), springConfig);

  useEffect(() => {
    const handleMouseMove = (e) => {
      const x = (e.clientX / window.innerWidth) - 0.5;
      const y = (e.clientY / window.innerHeight) - 0.5;
      setMousePosition({ x, y });
      mouseX.set(x * 50);
      mouseY.set(y * 50);
    };

    const handleScroll = () => {
      setScrollOffset(window.scrollY);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('scroll', handleScroll);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [mouseX, mouseY]);

  return (
    <div id="parallax-viewport" className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-slate-950">
      <div
        className="glow-orb w-[500px] h-[500px] bg-indigo-600/20 -top-10 -left-10"
        style={{
          transform: `translate(${mousePosition.x * 30}px, ${mousePosition.y * 30 + scrollOffset * 0.1}px)`,
        }}
      />
      <div
        className="glow-orb w-[400px] h-[400px] bg-blue-500/15 bottom-10 right-10"
        style={{
          transform: `translate(${mousePosition.x * -40}px, ${mousePosition.y * -40 + scrollOffset * -0.05}px)`,
        }}
      />
      <div
        className="absolute top-[20%] right-[15%] w-32 h-32 bg-white/[0.03] rounded-full border border-white/10 backdrop-blur-sm hidden md:block"
        style={{ transform: `translate(${mousePosition.x * 12}px, ${mousePosition.y * 12 + scrollOffset * 0.05}px)` }}
      />
      <div
        className="absolute bottom-[25%] left-[8%] w-24 h-24 bg-white/[0.03] rounded-full border border-white/10 backdrop-blur-sm rotate-12 hidden md:block"
        style={{ transform: `translate(${mousePosition.x * -18}px, ${mousePosition.y * -18 + scrollOffset * -0.05}px)` }}
      />
      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,#020617_90%)] bg-no-repeat w-full h-full opacity-60"
        style={{
          backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.015) 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />

      <motion.div
        className="absolute top-[15%] left-[6%] md:left-[12%] w-24 h-24 md:w-36 md:h-36 select-none opacity-85 z-10 hidden sm:block"
        style={{ x: mouseX, y: useSpring(useMotionValue(0), springConfig), rotate: useSpring(useMotionValue(15), springConfig) }}
        animate={{ y: [0, -15, 0], rotate: [15, 12, 18, 15] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
      >
        <img src={ASSETS.floatingWaterBottle} alt="Water Botella 3D" className="w-full h-full object-contain filter drop-shadow-[0_15px_30px_rgba(6,182,212,0.15)]" />
      </motion.div>

      <motion.div
        className="absolute top-[52%] left-[4%] md:left-[10%] w-[110px] h-[110px] md:w-[170px] md:h-[170px] select-none opacity-90 z-10 hidden sm:block"
        style={{ x: useSpring(useMotionValue(10), springConfig), y: useSpring(useMotionValue(-20), springConfig), rotate: useSpring(useMotionValue(-22), springConfig) }}
        animate={{ y: [-20, -5, -20], rotate: [-22, -26, -18, -22] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
      >
        <img src={ASSETS.floatingGrainBag} alt="Semillas 3D" className="w-full h-full object-contain filter drop-shadow-[0_20px_40px_rgba(168,85,247,0.18)]" />
      </motion.div>

      <motion.div
        className="absolute top-[35%] right-[5%] md:right-[11%] w-[130px] h-[130px] md:w-[195px] md:h-[195px] select-none opacity-85 z-10 hidden sm:block"
        style={{ x: useSpring(useMotionValue(-15), springConfig), y: useSpring(useMotionValue(10), springConfig), rotate: useSpring(useMotionValue(12), springConfig) }}
        animate={{ y: [10, 25, 10], rotate: [12, 9, 16, 12] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
      >
        <img src={ASSETS.floatingCargoBoxes} alt="Cargo Cajas 3D" className="w-full h-full object-contain filter drop-shadow-[0_25px_45px_rgba(234,179,8,0.15)]" />
      </motion.div>

      <div
        className="absolute bottom-[20%] left-[20%] w-px h-24 bg-gradient-to-t from-transparent via-cyan-500 to-transparent opacity-30 transform -rotate-12 blur-[1px] hidden lg:block"
        style={{ transform: `translate(${mousePosition.x * 60}px, ${mousePosition.y * 60 + scrollOffset * -0.1}px) rotate(-12deg)` }}
      />
      <div
        className="absolute top-[30%] left-[45%] w-[2px] h-16 bg-gradient-to-t from-transparent via-purple-500 to-transparent opacity-25 transform rotate-45 blur-[1px] hidden lg:block"
        style={{ transform: `translate(${mousePosition.x * -35}px, ${mousePosition.y * -35 + scrollOffset * 0.08}px) rotate(45deg)` }}
      />
    </div>
  );
}
