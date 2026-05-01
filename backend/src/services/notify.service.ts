import { Server as SocketServer, Socket } from 'socket.io';

/**
 * WebSocket notification service using Socket.io.
 * Manages real-time events for payment confirmations, cashback, streaks, etc.
 */
export class NotifyService {
  private static io: SocketServer | null = null;

  // Map of stellarId → Set of socket IDs
  private static userSockets = new Map<string, Set<string>>();

  /**
   * Initialize with Socket.io server instance.
   */
  static init(io: SocketServer) {
    this.io = io;

    io.on('connection', (socket: Socket) => {
      console.log(`[WS] Client connected: ${socket.id}`);

      // Client sends their stellarId to join their personal room
      socket.on('auth', (data: { stellarId: string }) => {
        if (data.stellarId) {
          socket.join(`user:${data.stellarId}`);

          // Track socket mapping
          if (!this.userSockets.has(data.stellarId)) {
            this.userSockets.set(data.stellarId, new Set());
          }
          this.userSockets.get(data.stellarId)!.add(socket.id);

          console.log(`[WS] ${data.stellarId} authenticated on socket ${socket.id}`);
        }
      });

      socket.on('disconnect', () => {
        // Clean up socket mapping
        for (const [stellarId, sockets] of this.userSockets) {
          sockets.delete(socket.id);
          if (sockets.size === 0) this.userSockets.delete(stellarId);
        }
        console.log(`[WS] Client disconnected: ${socket.id}`);
      });
    });
  }

  /**
   * Emit an event to a specific user by their Stellar ID.
   */
  static emitToUser(stellarId: string, event: string, data: unknown) {
    if (!this.io) {
      console.warn('[WS] Socket.io not initialized');
      return;
    }
    this.io.to(`user:${stellarId}`).emit(event, data);
  }

  /**
   * Emit an event to all connected clients.
   */
  static broadcast(event: string, data: unknown) {
    if (!this.io) return;
    this.io.emit(event, data);
  }

  /**
   * Get count of connected users.
   */
  static getConnectedCount(): number {
    return this.userSockets.size;
  }
}
