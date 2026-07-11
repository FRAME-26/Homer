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
const CAMERA_COLORS = [
  'from-blue-600 to-blue-800',
  'from-emerald-600 to-emerald-800',
  'from-amber-600 to-amber-800',
  'from-rose-600 to-rose-800',
];

const CAMERA_LABELS = ['摄像头 1', '摄像头 2', '摄像头 3', '摄像头 4'];

// ------- Component -------

function DirectorContent() {
  const searchParams = useSearchParams();
  const roomId = searchParams.get('room_id') || 'default';

  const clientRef = useRef<SignalingClient | null>(null);

  const [connected, setConnected] = useState(false);
  const [programIndex, setProgramIndex] = useState(0);
  const [aiMode, setAiMode] = useState(false);
  const [lastReason, setLastReason] = useState<string>('等待切换...');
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
        // Find the camera index and switch program
        if (decision.camera_id !== null) {
          const idx = decision.camera_id - 1;
          if (idx >= 0 && idx < CAMERA_LABELS.length) {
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
        setProgramIndex((prev) => (prev + 1) % CAMERA_LABELS.length);
        const reasons = [
          'AI 检测到主讲人移动',
          'AI 检测到观众注意力变化',
          'AI 自动切换至最佳视角',
          'AI 场景识别: 正在展示白板内容',
          'AI 检测到重点内容',
        ];
        const reason = reasons[Math.floor(Math.random() * reasons.length)];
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
    setProgramIndex((prev) => (prev + 1) % CAMERA_LABELS.length);
    setLastReason('手动切换至下一个摄像头');
  }, []);

  // ---- Toggle AI mode ----
  const handleToggleAiMode = useCallback(() => {
    setAiMode((prev) => !prev);
  }, []);

  return (
    <main className="flex min-h-screen flex-col bg-[#0a0a0f] text-white">
      {/* ===== Top Navigation Bar ===== */}
      <header className="flex items-center justify-between border-b border-gray-800 px-6 py-3">
        <div className="flex items-center gap-4">
          <h1 className="text-base font-bold tracking-tight">
            Autonomous AI Production Director
          </h1>
          <span className="text-xs text-gray-500">|</span>
          <span className="text-sm text-gray-400">
            房间: <span className="text-indigo-400">{roomId}</span>
          </span>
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
      </header>

      {/* ===== Main Content ===== */}
      <div className="flex flex-1 flex-col gap-6 p-6 lg:flex-row">
        {/* ===== Left / Top: Multiview Grid ===== */}
        <div className="flex-1">
          <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-500">
            Multiview
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {CAMERA_LABELS.map((label, index) => (
              <div
                key={index}
                className={`relative overflow-hidden rounded-xl transition-all duration-300 ${
                  index === programIndex
                    ? 'ring-2 ring-green-500 ring-offset-2 ring-offset-[#0a0a0f]'
                    : 'ring-1 ring-gray-700/50'
                }`}
              >
                {/* Simulated camera feed */}
                <div
                  className={`flex aspect-video items-center justify-center bg-gradient-to-br ${CAMERA_COLORS[index]}`}
                >
                  <div className="text-center">
                    <div className="mb-1 text-3xl">
                      {index === 0 ? '👤' : index === 1 ? '📋' : index === 2 ? '🖥️' : '👥'}
                    </div>
                    <div className="text-sm font-medium text-white/90">
                      {label}
                    </div>
                    {index === programIndex && (
                      <div className="mt-1 inline-block rounded bg-green-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-green-400">
                        Program
                      </div>
                    )}
                  </div>
                </div>

                {/* Camera label overlay */}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent px-3 py-2">
                  <span className="text-xs font-medium text-white">
                    {label}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ===== Right / Bottom: Program + Controls ===== */}
        <div className="w-full lg:w-96 xl:w-[28rem]">
          {/* Program Preview */}
          <div className="mb-4">
            <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-500">
              Program
            </h2>
            <div
              className={`overflow-hidden rounded-2xl ring-2 ${
                aiMode
                  ? 'ring-purple-500/50'
                  : 'ring-green-500/50'
              } transition-all duration-300`}
            >
              <div
                className={`flex aspect-video items-center justify-center bg-gradient-to-br ${CAMERA_COLORS[programIndex]}`}
              >
                <div className="text-center">
                  <div className="mb-2 text-6xl">
                    {programIndex === 0
                      ? '👤'
                      : programIndex === 1
                      ? '📋'
                      : programIndex === 2
                      ? '🖥️'
                      : '👥'}
                  </div>
                  <div className="text-xl font-bold text-white">
                    {CAMERA_LABELS[programIndex]}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="mb-4 space-y-3">
            <button
              onClick={handleManualSwitch}
              className="w-full rounded-lg border border-gray-700 bg-gray-900/40 px-4 py-3 text-sm font-medium text-white transition-all hover:border-indigo-500/50 hover:bg-indigo-950/30 active:scale-[0.98]"
            >
              手动切换
            </button>

            <button
              onClick={handleToggleAiMode}
              className={`w-full rounded-lg px-4 py-3 text-sm font-medium transition-all active:scale-[0.98] ${
                aiMode
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-600/25'
                  : 'border border-gray-700 bg-gray-900/40 text-gray-400 hover:border-purple-500/50 hover:bg-purple-950/30'
              }`}
            >
              {aiMode ? 'AI 自动模式 (已开启)' : 'AI 自动模式 (已关闭)'}
            </button>
          </div>

          {/* Switch reason */}
          <div className="mb-4 rounded-xl border border-gray-800 bg-gray-900/40 px-4 py-3">
            <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-gray-500">
              切换原因
            </div>
            <p className="text-sm text-gray-300">{lastReason}</p>
          </div>

          {/* Decision history */}
          <div>
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-gray-500">
              切换历史 ({decisions.length})
            </h3>
            <div className="max-h-64 space-y-1.5 overflow-y-auto">
              {decisions.length === 0 ? (
                <p className="py-4 text-center text-xs text-gray-600">
                  暂无切换记录
                </p>
              ) : (
                decisions.map((d, i) => (
                  <div
                    key={d.id || i}
                    className="rounded-lg border border-gray-800 bg-gray-900/20 px-3 py-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-indigo-400">
                        {d.camera_id !== null
                          ? `摄像头 ${d.camera_id}`
                          : '无'}
                      </span>
                      <span className="text-[10px] text-gray-600">
                        {new Date(d.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-gray-400">{d.reason}</p>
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
      <main className="flex min-h-screen items-center justify-center bg-[#0a0a0f]">
        <p className="text-gray-400">加载中...</p>
      </main>
    }>
      <DirectorContent />
    </Suspense>
  );
}