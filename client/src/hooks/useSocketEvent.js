import { useEffect } from 'react';
import { getSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';

export const useSocketEvent = (event, handler) => {
  const { token } = useAuth();

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !event || !handler) return undefined;

    socket.on(event, handler);
    return () => {
      socket.off(event, handler);
    };
  }, [event, handler, token]);
};
