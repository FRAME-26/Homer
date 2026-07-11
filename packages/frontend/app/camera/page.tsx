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
  const [cameraLabel, setCameraLabel] = useState('Speaker');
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
      setError('Camera access denied. Please check your permissions.');
    }
  }, []);

  // Connect to signaling server
  const handleConnect = useCallback(() => {
    setError(null);

    if (!sessionId.trim()) {
      setError('Please enter a Session ID.');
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
    <main className="flex min-h-screen flex-col" style={{ background: 'var(--swiss-white)' }}>
      {/* Red accent bar */}
      <div className="swiss-accent" style={{ width: '100%', height: 4 }} />

      {/* Header */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 24px',
          borderBottom: '1px solid var(--swiss-gray-100)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span className="swiss-h2" style={{ color: 'var(--swiss-black)', letterSpacing: '0.08em' }}>
            Camera Feed
          </span>
          <span style={{ color: 'var(--swiss-gray-200)', fontSize: 12 }}>|</span>
          <span className="swiss-label" style={{ color: 'var(--swiss-gray-400)' }}>
            Room: <span style={{ color: 'var(--swiss-black)', fontWeight: 500 }}>{roomId}</span>
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className={`swiss-dot ${connected ? 'swiss-dot--active' : 'swiss-dot--inactive'}`} />
          <span className="swiss-label" style={{ color: 'var(--swiss-gray-400)' }}>
            {connected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
      </header>

      <div className="flex flex-1 px-6 py-8" style={{ gap: 32 }}>
        {/* Left: Video Preview */}
        <div className="flex-1">
          <div
            style={{
              position: 'relative',
              background: 'var(--swiss-black)',
              aspectRatio: '16 / 9',
              overflow: 'hidden',
            }}
          >
            {cameraActive ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                }}
              >
                <div style={{ textAlign: 'center' }}>
                  <span className="swiss-label" style={{ color: 'var(--swiss-gray-500)', marginBottom: 8, display: 'block' }}>
                    Camera Offline
                  </span>
                  <span className="swiss-body" style={{ color: 'var(--swiss-gray-500)' }}>
                    Click <strong>Start Camera</strong> to activate
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Controls */}
        <div style={{ width: 280, flexShrink: 0 }}>
          {/* Error */}
          {error && (
            <div
              style={{
                marginBottom: 16,
                padding: '10px 14px',
                border: '1px solid var(--swiss-red)',
                fontSize: 12,
                color: 'var(--swiss-red)',
              }}
            >
              {error}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Session ID */}
            <div>
              <label htmlFor="cam-session-id" className="swiss-label" style={{ marginBottom: 6, display: 'block' }}>
                Session ID
              </label>
              <input
                id="cam-session-id"
                type="text"
                value={sessionId}
                onChange={(e) => setSessionId(e.target.value)}
                placeholder="enter session id..."
                className="swiss-input"
              />
            </div>

            {/* Camera Label */}
            <div>
              <label htmlFor="cam-label" className="swiss-label" style={{ marginBottom: 6, display: 'block' }}>
                Camera Label
              </label>
              <input
                id="cam-label"
                type="text"
                value={cameraLabel}
                onChange={(e) => setCameraLabel(e.target.value)}
                placeholder="e.g. Speaker, Wide, Close-up"
                className="swiss-input"
              />
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
              <button
                onClick={startCamera}
                disabled={cameraActive}
                className="swiss-btn swiss-btn-secondary"
                style={{ flex: 1 }}
              >
                {cameraActive ? 'Camera Active' : 'Start Camera'}
              </button>
              <button
                onClick={handleConnect}
                disabled={connected}
                className="swiss-btn swiss-btn-primary"
                style={{ flex: 1 }}
              >
                {connected ? 'Connected' : 'Connect'}
              </button>
            </div>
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
      <main style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', background: 'var(--swiss-white)' }}>
        <p className="swiss-body" style={{ color: 'var(--swiss-gray-400)' }}>Loading...</p>
      </main>
    }>
      <CameraContent />
    </Suspense>
  );
}