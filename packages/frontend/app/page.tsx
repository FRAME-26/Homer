'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function HomePage() {
  const router = useRouter();
  const [roomId, setRoomId] = useState('');

  const joinAsCamera = () => {
    const id = roomId.trim() || 'default';
    router.push(`/camera?room_id=${encodeURIComponent(id)}`);
  };

  const joinAsDirector = () => {
    const id = roomId.trim() || 'default';
    router.push(`/director?room_id=${encodeURIComponent(id)}`);
  };

  return (
    <main className="flex min-h-screen flex-col" style={{ background: 'var(--swiss-white)' }}>
      {/* Swiss red accent bar across top */}
      <div className="swiss-accent" style={{ width: '100%', height: 4 }} />

      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          {/* Title block — asymmetric Swiss composition */}
          <div className="mb-10">
            <span className="swiss-label" style={{ color: 'var(--swiss-red)', marginBottom: 12, display: 'block' }}>
              FRAME-26
            </span>
            <h1 className="swiss-h1" style={{ marginBottom: 6 }}>
              Autonomous
            </h1>
            <h1 className="swiss-h1" style={{ marginBottom: 6, paddingLeft: 24 }}>
              AI
            </h1>
            <h1 className="swiss-h1" style={{ paddingLeft: 48 }}>
              Director
            </h1>
            <span className="swiss-accent" style={{ marginTop: 16, marginBottom: 16 }} />
            <p className="swiss-body" style={{ color: 'var(--swiss-gray-500)', maxWidth: 280 }}>
              AI-driven autonomous camera switching and live production direction.
            </p>
          </div>

          {/* Room ID input */}
          <div className="mb-5">
            <label htmlFor="room-id" className="swiss-label" style={{ marginBottom: 8, display: 'block' }}>
              Room ID
            </label>
            <input
              id="room-id"
              type="text"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              placeholder="leave blank for default room"
              className="swiss-input"
            />
          </div>

          {/* Role selection — Swiss asymmetric button pair */}
          <div className="flex flex-col gap-2">
            <button
              onClick={joinAsCamera}
              className="swiss-btn swiss-btn-secondary"
              style={{ justifyContent: 'flex-start', padding: '14px 20px' }}
            >
              <span style={{ width: 20, textAlign: 'center' }}>◉</span>
              Camera
            </button>
            <button
              onClick={joinAsDirector}
              className="swiss-btn swiss-btn-primary"
              style={{ justifyContent: 'flex-start', padding: '14px 20px' }}
            >
              <span style={{ width: 20, textAlign: 'center' }}>◉</span>
              Director Console
            </button>
          </div>
        </div>
      </div>

      {/* Footer — Swiss-style micro typography */}
      <footer
        className="swiss-h3"
        style={{
          padding: '12px 24px',
          borderTop: '1px solid var(--swiss-gray-100)',
          display: 'flex',
          justifyContent: 'space-between',
        }}
      >
        <span>FRAME-26</span>
        <span>Hackathon MVP</span>
      </footer>
    </main>
  );
}