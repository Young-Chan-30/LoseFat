import React from 'react';

export default function CalorieRing({ eaten, target }) {
  const safeTarget = Math.max(1, target);
  const ratio = Math.min(1.15, eaten / safeTarget);
  const pct = Math.min(100, Math.round((eaten / safeTarget) * 100));
  const remain = target - eaten;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.min(1, ratio));

  const ringColor = remain < -120 ? '#f43f5e' : pct >= 85 ? '#10b981' : '#3b82f6';

  return (
    <div className="relative flex items-center justify-center w-32 h-32 shrink-0">
      <svg className="w-32 h-32 -rotate-90" viewBox="0 0 128 128">
        <circle cx="64" cy="64" r={radius} fill="none" stroke="currentColor" strokeWidth="11" className="text-slate-100 dark:text-slate-800" />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">{remain >= 0 ? '剩余大卡' : '超出大卡'}</span>
        <span className={`text-xl font-bold tabular-nums leading-tight mt-0.5 ${remain < -120 ? 'text-rose-500' : 'text-slate-900 dark:text-white'}`}>
          {Math.abs(remain)}
        </span>
        <span className="text-[11px] tabular-nums text-slate-400 dark:text-slate-500">{eaten} / {target}</span>
      </div>
    </div>
  );
}
