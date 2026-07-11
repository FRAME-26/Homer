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
    <main className="flex min-h-screen flex-col items-center justify-center px-4">
      {/* Background gradient */}
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-indigo-950/20 via-transparent to-transparent" />

      <div className="relative z-10 flex flex-col items-center gap-10 max-w-lg w-full">
        {/* Logo / Title */}
        <div className="text-center">
          <div className="mb-4 inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/25">
            <span className="text-3xl">🎬</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Autonomous AI
            <br />
            Production Director
          </h1>
          <p className="mt-3 text-sm text-gray-400">
            AI-driven autonomous camera switching and live production
          </p>
        </div>

        {/* Room ID input */}
        <div className="w-full">
          <label
            htmlFor="room-id"
            className="mb-1.5 block text-xs font-medium text-gray-400 uppercase tracking-wider"
          >
            房间号 (Room ID)
          </label>
          <input
            id="room-id"
            type="text"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            placeholder="留空使用默认房间"
            className="w-full rounded-lg border border-gray-700 bg-gray-900/60 px-4 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition-colors focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {/* Role selection buttons */}
        <div className="flex w-full flex-col gap-3 sm:flex-row">
          <button
            onClick={joinAsCamera}
            className="flex flex-1 items-center justify-center gap-3 rounded-xl border border-gray-700 bg-gray-900/40 px-6 py-4 text-base font-medium text-white transition-all hover:border-indigo-500/50 hover:bg-indigo-950/30 hover:shadow-lg hover:shadow-indigo-500/10 active:scale-[0.98]"
          >
            <span className="text-2xl">📷</span>
            <span>加入为摄像头 (Camera)</span>
          </button>

          <button
            onClick={joinAsDirector}
            className="flex flex-1 items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4 text-base font-medium text-white shadow-lg shadow-indigo-600/25 transition-all hover:from-indigo-500 hover:to-purple-500 hover:shadow-indigo-500/30 active:scale-[0.98]"
          >
            <span className="text-2xl">🎬</span>
            <span>加入为导播 (Director)</span>
          </button>
        </div>
      </div>
    </main>
  );
}