import { Server } from 'socket.io';
import User from '../models/User.js';
import { verifyToken } from '../utils/jwt.js';

let ioInstance = null;

export const initSocket = (httpServer, allowedOrigins) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true,
    },
  });

  ioInstance.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const decoded = verifyToken(token);
      const user = await User.findById(decoded.id);
      if (!user || !user.isActive) {
        return next(new Error('User unauthorized or inactive'));
      }

      socket.user = {
        id: user._id.toString(),
        role: user.role,
        name: user.name,
      };
      return next();
    } catch {
      return next(new Error('Invalid authentication token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const { id, role } = socket.user;

    // Every authenticated user gets a private room for their own updates
    socket.join(`user:${id}`);

    // Staff and admin join operational rooms
    if (role === 'staff' || role === 'admin') {
      socket.join('staff');
    }
    if (role === 'admin') {
      socket.join('admin');
    }

    socket.on('disconnect', () => {
      // Socket.IO handles room cleanup automatically
    });
  });

  return ioInstance;
};

export const getIO = () => ioInstance;

export const emitNewOrder = (order) => {
  if (!ioInstance) return;
  const studentId = order.student?._id?.toString() || order.student?.toString();
  ioInstance.to('staff').emit('order:new', order);
  if (studentId) {
    ioInstance.to(`user:${studentId}`).emit('order:created', order);
  }
};

export const emitOrderStatusUpdate = (order) => {
  if (!ioInstance) return;
  const studentId = order.student?._id?.toString() || order.student?.toString();
  ioInstance.to('staff').emit('order:updated', order);
  if (studentId) {
    ioInstance.to(`user:${studentId}`).emit('order:updated', order);
    if (order.orderStatus === 'Ready for Pickup') {
      ioInstance.to(`user:${studentId}`).emit('order:ready', {
        orderId: order._id,
        orderNumber: order.orderNumber,
        pickupToken: order.pickupToken,
      });
    }
  }
};

export const emitFoodAvailabilityUpdate = (foodItem) => {
  if (!ioInstance) return;
  ioInstance.emit('food:updated', foodItem);
};
