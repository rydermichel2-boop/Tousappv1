import type { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createRedisDuplicate, isRedisReady } from './redis.ts';
import { socketJoinSchema, socketMessageSchema, socketTypingSchema } from './schemas.ts';
import { findSessionByToken, loadDb, saveDb } from './store.ts';
import type { ChatMessage } from '../src/types.ts';

function getAllowedOrigins(): string[] {
  return (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter((o) => o.length > 0 && o !== '*');
}

function nowShortAr(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function attachRealtimeServer(httpServer: HttpServer): SocketIOServer {
  const allowedOrigins = getAllowedOrigins();

  const io = new SocketIOServer(httpServer, {
    // WebSocket-only transport as required by architecture (no long-polling)
    transports: ['websocket'],
    cors: {
      origin: allowedOrigins.length > 0 ? allowedOrigins : false,
      methods: ['GET', 'POST'],
      credentials: false,
    },
    maxHttpBufferSize: 1_000_000,
    pingInterval: 25_000,
    pingTimeout: 20_000,
  });

  // Wire Redis adapter for horizontal scaling across nodes (Upstash / Docker Redis)
  if (isRedisReady()) {
    const pubClient = createRedisDuplicate();
    const subClient = createRedisDuplicate();
    if (pubClient && subClient) {
      Promise.all([pubClient.connect(), subClient.connect()])
        .then(() => {
          io.adapter(createAdapter(pubClient, subClient));
        })
        .catch(() => {
          pubClient.disconnect();
          subClient.disconnect();
          console.warn('[realtime] Redis adapter unavailable — running single-node adapter.');
        });
    }
  }

  // Authenticate every WebSocket handshake with SHA-256 backed Bearer session token
  io.use((socket, next) => {
    const authToken =
      typeof socket.handshake.auth?.token === 'string'
        ? socket.handshake.auth.token
        : undefined;
    const header = socket.handshake.headers.authorization;
    const bearerToken =
      authToken ||
      (header && header.startsWith('Bearer ') ? header.slice(7).trim() : undefined);

    const db = loadDb();
    const session = findSessionByToken(db, bearerToken);
    if (!session || session.role !== 'user' || !session.userId) {
      next(new Error('Sesión inválida para chat en tiempo real.'));
      return;
    }

    socket.data.userId = session.userId;
    socket.data.email = session.email;
    next();
  });

  io.on('connection', (socket) => {
    const userId = String(socket.data.userId || '');
    socket.join(`user:${userId}`);

    socket.on('chat:join', (payload, ack) => {
      const parsed = socketJoinSchema.safeParse(payload);
      if (!parsed.success) {
        if (typeof ack === 'function') ack({ ok: false, error: 'Sala de chat inválida.' });
        return;
      }
      const db = loadDb();
      const exists = db.chats.some((c) => c.id === parsed.data.chatId);
      if (!exists) {
        if (typeof ack === 'function') ack({ ok: false, error: 'Conversación no encontrada.' });
        return;
      }
      socket.join(`chat:${parsed.data.chatId}`);
      if (typeof ack === 'function') ack({ ok: true, chatId: parsed.data.chatId });
    });

    socket.on('chat:typing', (payload) => {
      const parsed = socketTypingSchema.safeParse(payload);
      if (!parsed.success) return;
      socket.to(`chat:${parsed.data.chatId}`).emit('chat:typing', {
        chatId: parsed.data.chatId,
        userId,
        typing: parsed.data.typing,
      });
    });

    socket.on('chat:message', (payload, ack) => {
      const parsed = socketMessageSchema.safeParse(payload);
      if (!parsed.success) {
        if (typeof ack === 'function') ack({ ok: false, error: 'Mensaje inválido.' });
        return;
      }

      const { chatId, clientTempId, text } = parsed.data;
      const db = loadDb();
      const chat = db.chats.find((c) => c.id === chatId);
      if (!chat) {
        if (typeof ack === 'function') ack({ ok: false, error: 'Conversación no encontrada.' });
        return;
      }

      // Idempotency guard: prevent duplicate messages on reconnect/retry
      if (clientTempId) {
        const duplicate = chat.messages.find((m) => m.clientTempId === clientTempId);
        if (duplicate) {
          if (typeof ack === 'function') ack({ ok: true, message: duplicate, deduplicated: true });
          return;
        }
      }

      const author = db.users.find((u) => u.id === userId);
      const message: ChatMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        clientTempId,
        sender: 'me',
        senderName: author?.name || 'Usuario',
        text,
        timestamp: nowShortAr(),
      };

      chat.messages = [...chat.messages, message];
      chat.lastTimestamp = message.timestamp;
      saveDb(db);

      io.to(`chat:${chatId}`).emit('chat:message', { chatId, message });
      if (typeof ack === 'function') ack({ ok: true, message });
    });
  });

  return io;
}
