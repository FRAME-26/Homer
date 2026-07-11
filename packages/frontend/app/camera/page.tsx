'use client';

// MVP Placeholder: Camera capture without WebRTC SDP exchange
//
// This page captures local webcam video via getUserMedia and displays a
// preview. It connects to the signaling server to register as a camera
// participant, but does not yet perform WebRTC SDP offer/answer exchange.

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, useCallback } from 'react';
import { SignalingClient, getDefaultClient } from '../lib/signaling';
import type { SessionInfoMessage } from '../lib/types';

function CameraContent() {
  const searchParams = useSearchParams();
  const roomId = searchParams.get('room_id') || 'default';

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const clientRef = useRef<SignalingClient | null>(null);

  const [connected, setConnected] = useState(false);
  const [cameraLabel, setCameraLabel] = useState('主讲人');
  const [sessionId, setSessionId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  // Start camera capture
  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
      setError(null);
    } catch (err) {
      console.error('[Camera] Failed to access camera:', err);
      setError('无法访问摄像头，请检查摄像头权限。');
    }
  }, []);

  // Connect to signaling server
  const handleConnect = useCallback(() => {
    setError(null);

    if (!sessionId.trim()) {
      setError('请输入 Session ID。');
      return;
    }

    // Clean up previous connection
    if (clientRef.current) {
      clientRef.current.disconnect();
    }

    const client = getDefaultClient();
    clientRef.current = client;

    client.onStatus((status) => {
      setConnected(status);
    });

    client.onMessage((msg) => {
      if (msg.type === 'session_info') {
        const sessionMsg = msg as SessionInfoMessage;
        console.log('[Camera] Session info received:', sessionMsg.session);
      }
    });

    client.connect(roomId);
  }, [roomId, sessionId]);

  // Register camera after connection
  useEffect(() => {
    if (connected && clientRef.current) {
      clientRef.current.registerCamera(cameraLabel);
    }
  }, [connected, cameraLabel]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (clientRef.current) {
        clientRef.current.disconnect();
      }
    };
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center p-6">
      <div className="w-full max-w-3xl">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">Camera Feed</h1>
            <p className="text-sm text-gray-400">
              房间: <span className="text-indigo-400">{roomId}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-block h-2.5 w-2.5 rounded-full ${
                connected ? 'bg-green-500' : 'bg-red-500'
              }`}
            />
            <span className="text-sm text-gray-400">
              {connected ? '已连接' : '未连接'}
            </span>
          </div>
        </div>

        {/* Video preview */}
        <div className="relative mb-6 overflow-hidden rounded-2xl bg-gray-900 shadow-2xl shadow-black/50">
          {cameraActive ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex aspect-video items-center justify-center">
              <div className="text-center text-gray-500">
                <div className="mb-2 text-5xl">📷</div>
                <p className="text-sm">摄像头未启动</p>
              </div>
            </div>
          )}
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-4 rounded-lg border border-red-800/50 bg-red-950/30 px-4 py-3 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Controls */}
        <div className="space-y-4">
          {/* Session ID input */}
          <div>
            <label
              htmlFor="session-id"
              className="mb-1.5 block text-xs font-medium text-gray-400 uppercase tracking-wider"
            >
              Session ID
            </label>
            <input
              id="session-id"
              type="text"
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              placeholder="输入 Session ID..."
              className="w-full rounded-lg border border-gray-700 bg-gray-900/60 px-4 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition-colors focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Camera Label input */}
          <div>
            <label
              htmlFor="camera-label"
              className="mb-1.5 block text-xs font-medium text-gray-400 uppercase tracking-wider"
            >
              Camera Label
            </label>
            <input
              id="camera-label"
              type="text"
              value={cameraLabel}
              onChange={(e) => setCameraLabel(e.target.value)}
              placeholder="摄像头标签"
              className="w-full rounded-lg border border-gray-700 bg-gray-900/60 px-4 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition-colors focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Action buttons */}
          <div className="flex gap-3">
            <button
              onClick={startCamera}
              disabled={cameraActive}
              className="flex-1 rounded-lg border border-gray-700 bg-gray-900/40 px-4 py-2.5 text-sm font-medium text-white transition-all hover:border-indigo-500/50 hover:bg-indigo-950/30 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {cameraActive ? '摄像头已启动' : '启动摄像头'}
            </button>

            <button
              onClick={handleConnect}
              disabled={connected}
              className="flex-1 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-2.5 text-sm font-medium text-white transition-all hover:from-indigo-500 hover:to-purple-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {connected ? '已连接' : '连接'}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

// Core Infrastructure: Suspense boundary for useSearchParams
export default function CameraPage() {
  return (
    <Suspense fallback={
      <main className="flex min-h-screen items-center justify-center bg-[#0a0a0f]">
        <p className="text-gray-400">加载中...</p>
      </main>
    }>
      <CameraContent />
    </Suspense>
  );
}