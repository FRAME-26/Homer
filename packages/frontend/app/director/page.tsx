'use client';

// MVP Placeholder: Simulated camera feeds with colored placeholders
//
// This page provides a director-style control panel with:
// - A multiview grid showing simulated camera feeds
// - A program (main) preview area
// - Manual switching and AI auto-switch mode
// - WebSocket signaling connection
// - Director decision history display

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, useCallback } from 'react';
import { SignalingClient, getDefaultClient } from '../lib/signaling';
import type { DirectorDecision, DirectorDecisionMessage } from '../lib/types';

// ------- Simulated camera data -------
const CAMERA_SWISS_COLORS = [
  { bg: '#111111', label: 'CAM 01 — Speaker' },
  { bg: '#333333', label: 'CAM 02 — Wide' },
  { bg: '#555555', label: 'CAM 03 — Overhead' },
  { bg: '#777777', label: 'CAM 04 — Audience' },
];

const SWITCH_REASONS_EN = [
  'AI detected speaker movement to center frame',
  'AI detected shift in audience attention',
  'AI auto-switched to optimal camera angle',
  'AI scene recognition: whiteboard content detected',
  'AI detected key visual content in frame',
];

// ------- Component -------

function DirectorContent() {
  const searchParams = useSearchParams();
  const roomId = searchParams.get('room_id') || 'default';

  const clientRef = useRef<SignalingClient | null>(null);

  const [connected, setConnected] = useState(false);
  const [programIndex, setProgramIndex] = useState(0);
  const [aiMode, setAiMode] = useState(false);
  const [lastReason, setLastReason] = useState<string>('Awaiting switch...');
  const [decisions, setDecisions] = useState<DirectorDecision[]>([]);
  const aiTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ---- Signal handling ----

  useEffect(() => {
    const client = getDefaultClient();
    clientRef.current = client;

    client.onStatus((status) => {
      setConnected(status);
    });

    client.onMessage((msg) => {
      if (msg.type === 'director_decision') {
        const decisionMsg = msg as DirectorDecisionMessage;
        const decision = decisionMsg.decision;
        setDecisions((prev) => [decision, ...prev].slice(0, 50));
        setLastReason(decision.reason);
        if (decision.camera_id !== null) {
          const idx = decision.camera_id - 1;
          if (idx >= 0 && idx < CAMERA_SWISS_COLORS.length) {
            setProgramIndex(idx);
          }
        }
      }
    });

    client.connect(roomId);

    return () => {
      client.disconnect();
    };
  }, [roomId]);

  // Register as director when connected
  useEffect(() => {
    if (connected && clientRef.current) {
      clientRef.current.registerDirector();
    }
  }, [connected]);

  // ---- AI auto-switch mode ----
  useEffect(() => {
    if (aiMode) {
      aiTimerRef.current = setInterval(() => {
        setProgramIndex((prev) => (prev + 1) % CAMERA_SWISS_COLORS.length);
        const reason = SWITCH_REASONS_EN[Math.floor(Math.random() * SWITCH_REASONS_EN.length)];
        setLastReason(reason);
      }, 2500);
    } else {
      if (aiTimerRef.current) {
        clearInterval(aiTimerRef.current);
        aiTimerRef.current = null;
      }
    }

    return () => {
      if (aiTimerRef.current) {
        clearInterval(aiTimerRef.current);
      }
    };
  }, [aiMode]);

  // ---- Manual switch ----
  const handleManualSwitch = useCallback(() => {
    setProgramIndex((prev) => (prev + 1) % CAMERA_SWISS_COLORS.length);
    setLastReason('Manual switch to next camera');
  }, []);

  // ---- Toggle AI mode ----
  const handleToggleAiMode = useCallback(() => {
    setAiMode((prev) => !prev);
  }, []);

  const program = CAMERA_SWISS_COLORS[programIndex];

  return (
    <main className="flex min-h-screen flex-col" style={{ background: 'var(--swiss-white)' }}>
      {/* Red accent bar */}
      <div className="swiss-accent" style={{ width: '100%', height: 4 }} />

      {/* ===== Header ===== */}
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
            Director Console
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

      {/* ===== Main Content ===== */}
      <div className="flex flex-1" style={{ padding: 24, gap: 24 }}>
        {/* ===== Multiview Grid (Left) ===== */}
        <div className="flex-1" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <span className="swiss-h2">Multiview</span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {CAMERA_SWISS_COLORS.map((cam, index) => {
              const isProgram = index === programIndex;
              return (
                <div
                  key={index}
                  style={{
                    position: 'relative',
                    aspectRatio: '16 / 9',
                    background: cam.bg,
                    border: isProgram ? '2px solid var(--swiss-red)' : '1px solid var(--swiss-gray-100)',
                    transition: 'border 0.2s ease',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'default',
                  }}
                >
                  <div style={{ textAlign: 'center' }}>
                    <span
                      style={{
                        fontFamily: 'var(--font-sans)',
                        fontWeight: 700,
                        fontSize: 10,
                        letterSpacing: '0.15em',
                        textTransform: 'uppercase',
                        color: 'rgba(255,255,255,0.85)',
                      }}
                    >
                      {cam.label}
                    </span>
                    {isProgram && (
                      <div
                        style={{
                          marginTop: 6,
                          fontFamily: 'var(--font-sans)',
                          fontWeight: 700,
                          fontSize: 8,
                          letterSpacing: '0.2em',
                          textTransform: 'uppercase',
                          color: 'var(--swiss-red)',
                        }}
                      >
                        ● Program
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ===== Program + Controls (Right) ===== */}
        <div style={{ width: 340, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Program Preview */}
          <div>
            <span className="swiss-h2" style={{ marginBottom: 10, display: 'block' }}>Program</span>
            <div
              style={{
                position: 'relative',
                aspectRatio: '16 / 9',
                background: program.bg,
                border: aiMode ? '2px solid var(--swiss-red)' : '2px solid var(--swiss-black)',
                transition: 'border 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div style={{ textAlign: 'center' }}>
                <span
                  style={{
                    fontFamily: 'var(--font-sans)',
                    fontWeight: 700,
                    fontSize: 13,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: 'rgba(255,255,255,0.9)',
                  }}
                >
                  {program.label}
                </span>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <button
              onClick={handleManualSwitch}
              className="swiss-btn swiss-btn-secondary"
              style={{ justifyContent: 'center', width: '100%' }}
            >
              Manual Switch
            </button>
            <button
              onClick={handleToggleAiMode}
              className="swiss-btn"
              style={{
                justifyContent: 'center',
                width: '100%',
                background: aiMode ? 'var(--swiss-red)' : 'transparent',
                color: aiMode ? 'var(--swiss-white)' : 'var(--swiss-black)',
                border: aiMode ? 'none' : '1px solid var(--swiss-gray-200)',
              }}
            >
              {aiMode ? 'AI Mode: ON' : 'AI Mode: OFF'}
            </button>
          </div>

          {/* Switch Reason */}
          <div
            style={{
              border: '1px solid var(--swiss-gray-100)',
              padding: '12px 14px',
            }}
          >
            <span className="swiss-h3" style={{ marginBottom: 6, display: 'block' }}>Switch Reason</span>
            <p className="swiss-body" style={{ color: 'var(--swiss-gray-500)', margin: 0 }}>
              {lastReason}
            </p>
          </div>

          {/* Decision History */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span className="swiss-h3" style={{ marginBottom: 2, display: 'block' }}>
              History ({decisions.length})
            </span>
            <div style={{ maxHeight: 200, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
              {decisions.length === 0 ? (
                <p className="swiss-body" style={{ color: 'var(--swiss-gray-300)', textAlign: 'center', padding: '16px 0', margin: 0 }}>
                  No switches recorded yet
                </p>
              ) : (
                decisions.map((d, i) => (
                  <div
                    key={d.id || i}
                    style={{
                      padding: '8px 10px',
                      border: '1px solid var(--swiss-gray-100)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                      <span
                        style={{
                          fontFamily: 'var(--font-sans)',
                          fontWeight: 700,
                          fontSize: 10,
                          letterSpacing: '0.05em',
                          color: 'var(--swiss-black)',
                        }}
                      >
                        {d.camera_id !== null ? `CAM ${d.camera_id}` : '—'}
                      </span>
                      <span
                        style={{
                          fontFamily: 'var(--font-sans)',
                          fontWeight: 300,
                          fontSize: 10,
                          color: 'var(--swiss-gray-400)',
                        }}
                      >
                        {new Date(d.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p
                      style={{
                        margin: 0,
                        fontFamily: 'var(--font-sans)',
                        fontWeight: 300,
                        fontSize: 11,
                        color: 'var(--swiss-gray-500)',
                        lineHeight: 1.4,
                      }}
                    >
                      {d.reason}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

// Core Infrastructure: Suspense boundary for useSearchParams
export default function DirectorPage() {
  return (
    <Suspense fallback={
      <main style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', background: 'var(--swiss-white)' }}>
        <p className="swiss-body" style={{ color: 'var(--swiss-gray-400)' }}>Loading...</p>
      </main>
    }>
      <DirectorContent />
    </Suspense>
  );
}