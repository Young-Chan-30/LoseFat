import React from 'react';
import { getTodayStr, shiftDate } from '../lib/planData';

export default function ActivityHeatmap({ dailyLogs = [], onSelectDate }) {
  const today = getTodayStr();
  const logMap = {};
  dailyLogs.forEach((r) => { logMap[r.log_date] = r; });

  // Build last 35 days (5 weeks)
  const cells = [];
  for (let i = 34; i >= 0; i--) {
    const d = shiftDate(today, -i);
    const r = logMap[d];
    let score = 0;
    if (r) {
      if ((r.total_protein || 0) >= 150) score += 1;
      if (r.day_type === 'rest' || (r.steps || 0) >= 10000 || r.cardio_topup_done) score += 1;
      if (r.morning_weight_kg) score += 1;
    }
    cells.push({ date: d, score, log: r });
  }

  let streak = 0;
  for (let i = cells.length - 1; i >= 0; i--) {
    if (cells[i].score >= 1) streak++;
    else if (i < cells.length - 1) break;
  }

  const colorClass = (s) => {
    if (s === 0) return 'bg-slate-100 dark:bg-slate-800 text-slate-400';
    if (s === 1) return 'bg-emerald-200 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-200';
    if (s === 2) return 'bg-emerald-400 dark:bg-emerald-700 text-white';
    return 'bg-emerald-600 dark:bg-emerald-500 text-white';
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">近 35 天减脂打卡热力图</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">按每日蛋白达标 + 1 万步/有氧 + 晨重记录着色，点击任意格子跳转该日</p>
        </div>
        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 tabular-nums">
          连续打卡 {streak} 天
        </span>
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((c) => (
          <button
            key={c.date}
            type="button"
            onClick={() => onSelectDate(c.date)}
            title={`${c.date} · 完成度 ${c.score}/3`}
            className={`h-9 rounded-lg text-[11px] font-semibold tabular-nums flex items-center justify-center transition hover:ring-2 hover:ring-blue-500 ${colorClass(c.score)}`}
          >
            {c.date.slice(8)}
          </button>
        ))}
      </div>
    </div>
  );
}
