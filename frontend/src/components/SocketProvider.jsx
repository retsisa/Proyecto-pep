import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const s = io('/', { transports: ['websocket', 'polling'] });
    s.on('connect', () => {
      setConnected(true);
      try {
        const user = JSON.parse(localStorage.getItem('user'));
        if (user) {
          s.emit('join', user.rol);
          s.emit('join-user', user.id);
        }
      } catch {}
    });
    s.on('disconnect', () => { setConnected(false); });
    setSocket(s);
    return () => s.close();
  }, []);

  return (
    <SocketContext.Provider value={{ socket, connected }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}

export function useNotifications(callback) {
  const { socket } = useSocket();
  useEffect(() => {
    if (!socket) return;
    const events = [
      'notificaciones',
      'notificaciones_parcial',
      'pedido_actualizado',
      'pedido_creado',
      'pedido_estado_cambiado',
      'nueva_solicitud',
      'orden_pendiente_pago',
      'compra_pagada',
      'compra_directa_creada',
      'mercaderia_recibida',
      'nueva_orden_pago'
    ];
    events.forEach(ev => socket.on(ev, callback));
    return () => {
      events.forEach(ev => socket.off(ev, callback));
    };
  }, [socket, callback]);
}
