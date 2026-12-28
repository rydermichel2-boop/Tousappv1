import { io, Socket } from 'socket.io-client';
import { API_BASE, getStoredToken } from '../api';

const RAW_WS_URL = (process.env.EXPO_PUBLIC_WS_URL || API_BASE).replace(/\/+$/, '');
const WS_URL = RAW_WS_URL.replace(/^http:\/\//i, 'ws://').replace(/^https:\/\//i, 'wss://');

let socket: Socket | null = null;

export async function connectRealtimeSocket(): Promise<Socket | null> {
  const token = await getStoredToken();
  if (!token) return null;

  if (socket && socket.connected) {
    return socket;
  }

  if (socket) {
    socket.disconnect();
  }

  socket = io(WS_URL, {
    // WebSocket-only transport (matches server configuration)
    transports: ['websocket'],
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
    auth: { token },
  });

  return socket;
}

export function getRealtimeSocket(): Socket | null {
  return socket;
}

export function disconnectRealtimeSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function joinChatRoom(chatId: string): void {
  socket?.emit('chat:join', { chatId });
}

export function emitChatTyping(chatId: string, typing: boolean): void {
  socket?.emit('chat:typing', { chatId, typing });
}

export function sendRealtimeMessage(
  payload: { chatId: string; text: string; clientTempId: string },
  onAck?: (res: { ok: boolean; error?: string; deduplicated?: boolean }) => void,
): void {
  if (!socket || !socket.connected) {
    onAck?.({ ok: false, error: 'Sin conexión en tiempo real.' });
    return;
  }
  socket.emit('chat:message', payload, onAck);
}
