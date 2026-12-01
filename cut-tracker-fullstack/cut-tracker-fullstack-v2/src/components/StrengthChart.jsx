import React from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';

function calcE1RM(weight, repsStr) {
  const w = Number(weight);
  const r = parseFloat(String(repsStr || '1').split(/[–-]/)[0]);
  if (!w || isNaN(w) || !r || isNaN(r)) return null;
  if (r <= 1) return Math.round(w);
  return Math.round(w * (1 + r / 30));
}

export default function StrengthChart({ workoutSets = [] }) {
  const byDate = {};
  workoutSets.forEach((s) => {
    if (!s.done || !s.weight_kg) return;
    const name = s.exercise_name || '';
    let key = null;
    if (name.includes('深蹲') && !name.includes('哈克') && !name.includes('暂停')) key = 'squat';
    else if (name.includes('杠铃卧推')) key = 'bench';
    else if (name.includes('硬拉') && !name.includes('罗马尼亚')) key = 'deadlift';
    if (!key) return;

    const e1rm = calcE1RM(s.weight_kg, s.reps);
    if (!e1rm) return;
    if (!byDate[s.log_date]) byDate[s.log_date] = { date: s.log_date.slice(5) };
    byDate[s.log_date][key] = Math.max(byDate[s.log_date][key] || 0, e1rm);
  });

  const data = Object.entries(byDate)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([, v]) => v);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 sm:p-5">
      <div className="mb-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">三大项 e1RM 保力量走势（Epley 估算）</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">根据你勾选完成的深蹲 / 卧推 / 硬拉工作组自动换算，监控减脂期是否掉力量</p>
      </div>
      {data.length === 0 ? (
        <div className="py-10 text-center text-xs sm:text-sm text-slate-400">在「训练」页勾选完成深蹲、卧推或硬拉主项组后，这里会自动画出三大项力量走势</div>
      ) : (
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.2} />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#94a3b8" />
              <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11 }} stroke="#94a3b8" />
              <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.15)' }} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Line type="monotone" dataKey="deadlift" name="硬拉 e1RM(kg)" stroke="#10b981" strokeWidth={2.5} connectNulls />
              <Line type="monotone" dataKey="squat" name="深蹲 e1RM(kg)" stroke="#3b82f6" strokeWidth={2.5} connectNulls />
              <Line type="monotone" dataKey="bench" name="卧推 e1RM(kg)" stroke="#f59e0b" strokeWidth={2.5} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
