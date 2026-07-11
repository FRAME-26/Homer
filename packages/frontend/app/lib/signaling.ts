// MVP Placeholder: Simple WebSocket signaling, no SDP exchange yet
//
// This module provides a lightweight WebSocket-based signaling client
// for camera/director registration and message exchange.
// WebRTC SDP offer/answer exchange is not implemented in this MVP.

import type {
  SignalingMessage,
  RegisterMessage,
  SessionInfo,
  DirectorDecision,
} from './types';

export type MessageHandler = (message: SignalingMessage) => void;
export type StatusHandler = (connected: boolean) => void;

/**
 * WebSocket signaling client for connecting to the director server.
 *
 * @remarks
 * Uses native WebSocket (no socket.io). Supports automatic reconnection
 * with exponential backoff.
 */
export class SignalingClient {
  private ws: WebSocket | null = null;
  private roomId: string = '';
  private messageHandlers: Set<MessageHandler> = new Set();
  private statusHandlers: Set<StatusHandler> = new Set();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private baseReconnectDelay = 1000; // 1 second
  private shouldReconnect = false;
  private serverUrl: string;

  // Core Infrastructure: Default WebSocket URL on port 8000 (backend)
  constructor(serverUrl: string = 'ws://localhost:8000/ws') {
    this.serverUrl = serverUrl;
  }

  /**
   * Connect to the WebSocket signaling server for a given room.
   * @param roomId - The room/session identifier.
   */
  connect(roomId: string): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      console.warn('[SignalingClient] Already connected.');
      return;
    }

    this.roomId = roomId;
    this.shouldReconnect = true;
    this.reconnectAttempts = 0;
    this.createConnection();
  }

  /**
   * Disconnect from the signaling server and stop reconnection.
   */
  disconnect(): void {
    this.shouldReconnect = false;
    this.clearReconnectTimer();
    if (this.ws) {
      this.ws.onopen = null;
      this.ws.onclose = null;
      this.ws.onerror = null;
      this.ws.onmessage = null;
      this.ws.close();
      this.ws = null;
    }
    this.notifyStatus(false);
  }

  /**
   * Register a callback for incoming signaling messages.
   */
  onMessage(handler: MessageHandler): () => void {
    this.messageHandlers.add(handler);
    return () => this.messageHandlers.delete(handler);
  }

  /**
   * Register a callback for connection status changes.
   */
  onStatus(handler: StatusHandler): () => void {
    this.statusHandlers.add(handler);
    return () => this.statusHandlers.delete(handler);
  }

  /**
   * Send a signaling message as JSON.
   */
  send(message: SignalingMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      console.warn('[SignalingClient] Cannot send message: not connected.');
    }
  }

  /**
   * Convenience: send a register message for a camera role.
   */
  registerCamera(cameraLabel: string): void {
    const msg: RegisterMessage = {
      type: 'register',
      room_id: this.roomId,
      role: 'camera',
      camera_label: cameraLabel,
    };
    this.send(msg);
  }

  /**
   * Convenience: send a register message for a director role.
   */
  registerDirector(): void {
    const msg: RegisterMessage = {
      type: 'register',
      room_id: this.roomId,
      role: 'director',
    };
    this.send(msg);
  }

  /** Whether the client is currently connected. */
  get isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  // ---- Private helpers ----

  private createConnection(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    const url = `${this.serverUrl}?room_id=${encodeURIComponent(this.roomId)}`;
    console.log(`[SignalingClient] Connecting to ${url} ...`);

    try {
      this.ws = new WebSocket(url);
    } catch (err) {
      console.error('[SignalingClient] Failed to create WebSocket:', err);
      this.scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      console.log('[SignalingClient] Connected.');
      this.reconnectAttempts = 0;
      this.notifyStatus(true);
    };

    this.ws.onclose = (event) => {
      console.log(`[SignalingClient] Disconnected (code=${event.code}).`);
      this.notifyStatus(false);
      if (this.shouldReconnect) {
        this.scheduleReconnect();
      }
    };

    this.ws.onerror = (error) => {
      console.error('[SignalingClient] WebSocket error:', error);
      // onclose will be called after onerror, so reconnect is handled there.
    };

    this.ws.onmessage = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data) as SignalingMessage;
        this.messageHandlers.forEach((handler) => handler(data));
      } catch (err) {
        console.error('[SignalingClient] Failed to parse message:', err);
      }
    };
  }

  private scheduleReconnect(): void {
    if (!this.shouldReconnect) return;
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.warn('[SignalingClient] Max reconnect attempts reached.');
      return;
    }

    const delay =
      this.baseReconnectDelay * Math.pow(2, this.reconnectAttempts);
    this.reconnectAttempts++;

    console.log(
      `[SignalingClient] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}) ...`
    );

    this.clearReconnectTimer();
    this.reconnectTimer = setTimeout(() => {
      this.createConnection();
    }, delay);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private notifyStatus(connected: boolean): void {
    this.statusHandlers.forEach((handler) => handler(connected));
  }
}

// Export singleton factory for convenience
let _defaultClient: SignalingClient | null = null;

/**
 * Get or create a default singleton SignalingClient instance.
 */
export function getDefaultClient(
  serverUrl?: string
): SignalingClient {
  if (!_defaultClient) {
    _defaultClient = new SignalingClient(serverUrl);
  }
  return _defaultClient;
}