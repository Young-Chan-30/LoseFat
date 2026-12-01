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

  // 14-day smart calibration insight
  let insight = '连续记录 7 天以上晨重后，这里会自动评估你的周均降速并给出热量/步数微调建议。';
  if (chartData.length >= 8) {
    const latestAvg = chartData[chartData.length - 1].avg7;
    const prevAvg = chartData[Math.max(0, chartData.length - 8)].avg7;
    const weeklyDrop = Number((prevAvg - latestAvg).toFixed(2));
    if (weeklyDrop < 0.3) {
      insight = `近 7 天均重变化 -${weeklyDrop} kg（略慢于 0.45–0.6 kg 目标）：建议优先确保每天满 10,000 步，或把训练日晚餐从 2 个馒头调成 1 个馒头 + 1 根香蕉。`;
    } else if (weeklyDrop > 0.9) {
      insight = `近 7 天均重下降 ${weeklyDrop} kg（偏快）：为防止掉力量，建议训练日练后多加 1 根香蕉或半个馒头。`;
    } else {
      insight = `近 7 天均重稳步下降 ${weeklyDrop} kg，完美落在保力量黄金区间（0.45–0.7 kg/周），保持当前饮食与步数节奏即可！`;
    }
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">晨起体重与 7 天移动平均曲线</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">浅蓝点为单日晨重，绿线为 7 天平滑均重（抗水分波动）</p>
        </div>
        {chartData.length > 0 && (
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-full tabular-nums">
            最新 7 日均重：{chartData[chartData.length - 1].avg7} kg
          </span>
        )}
      </div>

      {chartData.length === 0 ? (
        <div className="py-10 text-center text-xs sm:text-sm text-slate-400">在「饮食」页填入晨重后自动生成曲线</div>
      ) : (
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.2} />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#94a3b8" />
              <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{ fontSize: 11 }} stroke="#94a3b8" />
              <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.15)' }} />
              <ReferenceLine y={89} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: '89kg', fontSize: 11, fill: '#f59e0b' }} />
              <ReferenceLine y={84} stroke="#10b981" strokeDasharray="4 4" label={{ value: '84kg', fontSize: 11, fill: '#10b981' }} />
              <Line type="monotone" dataKey="weight" name="单日晨重(kg)" stroke="#60a5fa" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="avg7" name="7天均重(kg)" stroke="#10b981" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/50 text-xs text-blue-900 dark:text-blue-200">
        <strong>智能校准建议：</strong>{insight}
      </div>
    </div>
  );
}
