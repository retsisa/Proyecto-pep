import { useState, useEffect, useCallback } from 'react';

const CARRITO_KEY = 'carrito_persistente';
const CLIENTE_KEY = 'cliente_seleccionado';

export function useCarritoPersistente() {
  const [carrito, setCarritoState] = useState(() => {
    try {
      const saved = localStorage.getItem(CARRITO_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [clienteId, setClienteIdState] = useState(() => localStorage.getItem(CLIENTE_KEY) || '');

  useEffect(() => { localStorage.setItem(CARRITO_KEY, JSON.stringify(carrito)); }, [carrito]);

  const setClienteId = useCallback((id) => {
    setClienteIdState(id);
    if (id) localStorage.setItem(CLIENTE_KEY, id);
    else localStorage.removeItem(CLIENTE_KEY);
  }, []);

  const setCarrito = useCallback((items) => setCarritoState(items), []);

  const agregar = useCallback((producto, cantidad) => {
    setCarritoState(prev => {
      const existente = prev.find(item => item.id === producto.id);
      if (existente) {
        return prev.map(item => item.id === producto.id ? { ...item, cantidad: item.cantidad + cantidad } : item);
      }
      return [...prev, { id: producto.id, nombre: producto.nombre, precio: producto.precio, cantidad }];
    });
  }, []);

  const eliminar = useCallback((id) => {
    setCarritoState(prev => prev.filter(item => item.id !== id));
  }, []);

  const limpiar = useCallback(() => {
    setCarritoState([]);
    setClienteIdState('');
    localStorage.removeItem(CLIENTE_KEY);
  }, []);

  return { carrito, setCarrito, clienteId, setClienteId, agregar, eliminar, limpiar };
}
