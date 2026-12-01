import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Timer } from 'lucide-react';

export default function RestTimer({ triggerSec, triggerNonce }) {
  const [total, setTotal] = useState(180);
  const [left, setLeft] = useState(180);
  const [running, setRunning] = useState(false);
  const [muted, setMuted] = useState(false);
  const timerRef = useRef(null);

  function beep() {
    if (muted) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } catch {}
  }

  useEffect(() => {
    if (triggerNonce > 0 && triggerSec > 0) {
      setTotal(triggerSec);
      setLeft(triggerSec);
      setRunning(true);
    }
  }, [triggerSec, triggerNonce]);

  useEffect(() => {
    if (!running) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => {
      setLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          setRunning(false);
          beep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [running, muted]);

  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');

  return (
    <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg p-3 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
          <Timer className="w-4 h-4" />
          <span className={`text-lg font-bold tabular-nums w-14 ${left === 0 ? 'text-emerald-500' : 'text-slate-900 dark:text-white'}`}>{mm}:{ss}</span>
        </div>
        <div className="flex items-center gap-1">
          {[60, 90, 120, 180, 240].map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => { setTotal(sec); setLeft(sec); setRunning(true); }}
              className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-slate-700 dark:text-slate-200 transition"
            >
              {sec >= 120 ? `${sec / 60}分` : `${sec}秒`}
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            if (!running && left === 0) setLeft(total);
            setRunning((r) => !r);
          }}
          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-white transition ${running ? 'bg-amber-500 hover:bg-amber-600' : 'bg-blue-600 hover:bg-blue-700'}`}
        >
          {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {running ? '暂停' : '开始'}
        </button>
        <button
          type="button"
          onClick={() => { setRunning(false); setLeft(total); }}
          className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
          title="重置"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
          title="提示音"
        >
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
}
