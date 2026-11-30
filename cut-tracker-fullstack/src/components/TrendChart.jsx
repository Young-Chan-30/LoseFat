import React from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, ReferenceLine, CartesianGrid } from 'recharts';

export default function TrendChart({ dailyLogs = [] }) {
  const sorted = [...dailyLogs]
    .filter((r) => r.morning_weight_kg && Number(r.morning_weight_kg) > 0)
    .sort((a, b) => a.log_date.localeCompare(b.log_date));

  const chartData = sorted.map((row, idx) => {
    const slice = sorted.slice(Math.max(0, idx - 6), idx + 1);
    const avg7 = slice.reduce((acc, x) => acc + Number(x.morning_weight_kg), 0) / slice.length;
    return {
      date: row.log_date.slice(5),
      weight: Number(row.morning_weight_kg),
      avg7: Number(avg7.toFixed(2)),
    };
  });

  if (chartData.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-sm text-slate-500">
        填写至少 1 天的「今日晨重」后，这里会自动绘制你的每日体重与 7 天移动平均曲线（含 89 kg 与 84 kg 目标线）。
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">晨起体重与 7 天移动平均趋势</h2>
          <p className="text-xs text-slate-500">蓝点为单日晨重，绿线为 7 天平滑均重（抗水分波动核心指标）</p>
        </div>
        <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full tabular-nums">
          最新均重：{chartData[chartData.length - 1].avg7} kg
        </span>
      </div>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#94a3b8" />
            <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{ fontSize: 12 }} stroke="#94a3b8" />
            <Tooltip />
            <ReferenceLine y={89} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: '一阶段 89kg', fontSize: 11, fill: '#b45309' }} />
            <ReferenceLine y={84} stroke="#10b981" strokeDasharray="4 4" label={{ value: '终极 84kg', fontSize: 11, fill: '#047857' }} />
            <Line type="monotone" dataKey="weight" name="单日晨重(kg)" stroke="#93c5fd" strokeWidth={2} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="avg7" name="7天均重(kg)" stroke="#10b981" strokeWidth={3} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
