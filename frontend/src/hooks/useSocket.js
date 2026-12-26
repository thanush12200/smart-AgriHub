import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { IS_DEMO } from '../api/mode';

export const useSocketAlerts = (region) => {
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    if (IS_DEMO || !region) return;

    const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001');

    socket.on('connect', () => {
      socket.emit('join_region', region);
    });

    socket.on('weather_alerts', (incoming) => {
      setAlerts(incoming);
    });

    return () => {
      socket.disconnect();
    };
  }, [region]);

  return alerts;
};
