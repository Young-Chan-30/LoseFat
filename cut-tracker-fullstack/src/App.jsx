import React, { useEffect, useMemo, useState } from 'react';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import {
  DAYS_META,
  STAGES,
  SWAP_OPTIONS,
  WAVE_CONFIG,
  buildMealsForDay,
  calcKcal,
  getDayKeyFromDate,
  getExercisesForDay,
  getTodayStr,
} from './lib/planData';
import { exportHistoryToExcel } from './lib/exportExcel';
import AuthGate from './components/AuthGate';
import TrendChart from './components/TrendChart';

const LOCAL_STORE_KEY = 'cut_fullstack_local_demo_v1';

export default function App() {
  const [session, setSession] = useState(null);
  const [demoMode, setDemoMode] = useState(!isSupabaseConfigured);
  const [tab, setTab] = useState('diet');
  const [selectedDate, setSelectedDate] = useState(getTodayStr());
  const [profile, setProfile] = useState({
    squat_1rm: 200,
    bench_1rm: 120,
    deadlift_1rm: 230,
    step_target: 10000,
    current_stage: 'p1',
    current_week: 2,
  });
  const [allDailyLogs, setAllDailyLogs] = useState([]);
  const [allWorkoutSets, setAllWorkoutSets] = useState([]);
  const [syncStatus, setSyncStatus] = useState('已就绪');

  // Auth listener
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_ev, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  // Load data (Supabase or Local Demo)
  useEffect(() => {
    if (demoMode) {
      try {
        const raw = localStorage.getItem(LOCAL_STORE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.profile) setProfile(parsed.profile);
          if (parsed.dailyLogs) setAllDailyLogs(parsed.dailyLogs);
          if (parsed.workoutSets) setAllWorkoutSets(parsed.workoutSets);
        }
      } catch {}
      return;
    }
    if (!session || !supabase) return;

    (async () => {
      setSyncStatus('云端同步中...');
      const uid = session.user.id;
      const [{ data: p }, { data: dl }, { data: ws }] = await Promise.all([
        supabase.from('user_profiles').select('*').eq('user_id', uid).maybeSingle(),
        supabase.from('daily_logs').select('*').eq('user_id', uid).order('log_date', { ascending: false }).limit(180),
        supabase.from('workout_sets').select('*').eq('user_id', uid).order('log_date', { ascending: false }).limit(1000),
      ]);
      if (p) setProfile(p);
      else await supabase.from('user_profiles').upsert({ user_id: uid, ...profile });
      if (dl) setAllDailyLogs(dl);
      if (ws) setAllWorkoutSets(ws);
      setSyncStatus('云端已同步');
    })();
  }, [session, demoMode]);

  function persistDemo(nextProfile, nextDaily, nextSets) {
    try {
      localStorage.setItem(
        LOCAL_STORE_KEY,
        JSON.stringify({ profile: nextProfile, dailyLogs: nextDaily, workoutSets: nextSets })
      );
    } catch {}
  }

  const dayKey = getDayKeyFromDate(selectedDate);
  const dayMeta = DAYS_META[dayKey];
  const currentLog = useMemo(() => {
    const found = allDailyLogs.find((r) => r.log_date === selectedDate);
    return (
      found || {
        log_date: selectedDate,
        stage: profile.current_stage,
        day_type: dayMeta.type,
        morning_weight_kg: '',
        steps: 0,
        cardio_topup_done: false,
        skin_off: true,
        water_ok: false,
        meals_done: {},
        swaps: {},
        extras: [],
        notes: '',
      }
    );
  }, [allDailyLogs, selectedDate, profile.current_stage, dayMeta.type]);

  const meals = useMemo(
    () => buildMealsForDay(dayKey, currentLog.stage || profile.current_stage, currentLog.swaps || {}),
    [dayKey, currentLog.stage, profile.current_stage, currentLog.swaps]
  );

  const computedTotals = useMemo(() => {
    let p = 0, c = 0, f = 0;
    meals.forEach((m) => {
      if (currentLog.meals_done?.[m.id]) {
        p += m.p; c += m.c; f += m.f;
      }
    });
    (currentLog.extras || []).forEach((x) => {
      p += Number(x.p || 0); c += Number(x.c || 0); f += Number(x.f || 0);
    });
    return { p: Math.round(p), c: Math.round(c), f: Math.round(f), kcal: calcKcal(p, c, f) };
  }, [meals, currentLog.meals_done, currentLog.extras]);

  async function saveDailyLog(patchObj) {
    const merged = { ...currentLog, ...patchObj, log_date: selectedDate, day_type: dayMeta.type };
    // Recalculate totals to store cleanly in DB for Excel export
    const mList = buildMealsForDay(dayKey, merged.stage || profile.current_stage, merged.swaps || {});
    let p = 0, c = 0, f = 0;
    mList.forEach((m) => {
      if (merged.meals_done?.[m.id]) { p += m.p; c += m.c; f += m.f; }
    });
    (merged.extras || []).forEach((x) => {
      p += Number(x.p || 0); c += Number(x.c || 0); f += Number(x.f || 0);
    });
    merged.total_protein = Math.round(p * 10) / 10;
    merged.total_carbs = Math.round(c * 10) / 10;
    merged.total_fat = Math.round(f * 10) / 10;
    merged.total_kcal = calcKcal(p, c, f);

    const nextLogs = [merged, ...allDailyLogs.filter((r) => r.log_date !== selectedDate)];
    setAllDailyLogs(nextLogs);

    if (demoMode || !session || !supabase) {
      persistDemo(profile, nextLogs, allWorkoutSets);
      setSyncStatus('本地已保存');
      return;
    }

    setSyncStatus('保存中...');
    const payload = {
      user_id: session.user.id,
      log_date: merged.log_date,
      stage: merged.stage,
      day_type: merged.day_type,
      morning_weight_kg: merged.morning_weight_kg === '' ? null : Number(merged.morning_weight_kg),
      steps: Number(merged.steps || 0),
      cardio_topup_done: Boolean(merged.cardio_topup_done),
      skin_off: Boolean(merged.skin_off),
      water_ok: Boolean(merged.water_ok),
      meals_done: merged.meals_done || {},
      swaps: merged.swaps || {},
      extras: merged.extras || [],
      total_kcal: merged.total_kcal,
      total_protein: merged.total_protein,
      total_carbs: merged.total_carbs,
      total_fat: merged.total_fat,
      notes: merged.notes || '',
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase.from('daily_logs').upsert(payload, { onConflict: 'user_id,log_date' });
    setSyncStatus(error ? `同步失败: ${error.message}` : '云端已同步');
  }

  async function saveProfile(patchObj) {
    const next = { ...profile, ...patchObj };
    setProfile(next);
    if (demoMode || !session || !supabase) {
      persistDemo(next, allDailyLogs, allWorkoutSets);
      return;
    }
    await supabase.from('user_profiles').upsert({ user_id: session.user.id, ...next, updated_at: new Date().toISOString() });
  }

  async function saveWorkoutSet(ex, setIdx, patchObj) {
    const existing = allWorkoutSets.find(
      (s) => s.log_date === selectedDate && s.exercise_id === ex.id && s.set_index === setIdx
    ) || {
      log_date: selectedDate,
      week_num: profile.current_week,
      day_key: dayKey,
      exercise_id: ex.id,
      exercise_name: ex.name,
      set_index: setIdx,
      weight_kg: ex.defaultKg,
      reps: ex.reps,
      rpe: '8',
      done: false,
    };
    const updated = { ...existing, ...patchObj };
    const nextSets = [
      updated,
      ...allWorkoutSets.filter(
        (s) => !(s.log_date === selectedDate && s.exercise_id === ex.id && s.set_index === setIdx)
      ),
    ];
    setAllWorkoutSets(nextSets);

    if (demoMode || !session || !supabase) {
      persistDemo(profile, allDailyLogs, nextSets);
      return;
    }
    await supabase.from('workout_sets').upsert(
      { user_id: session.user.id, ...updated, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,log_date,exercise_id,set_index' }
    );
  }

  if (!session && !demoMode) {
    return <AuthGate onDemoMode={() => setDemoMode(true)} />;
  }

  const target = dayMeta.isTrain
    ? STAGES[currentLog.stage || 'p1'].train
    : STAGES[currentLog.stage || 'p1'].rest;
  const exercises = getExercisesForDay(
    dayKey,
    { squat: profile.squat_1rm, bench: profile.bench_1rm, deadlift: profile.deadlift_1rm },
    profile.current_week
  );
  const deficitSteps = dayMeta.type === 'rest' ? 0 : Math.max(0, (profile.step_target || 10000) - (currentLog.steps || 0));

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <div className="max-w-4xl mx-auto px-3 sm:px-5 pt-4 sm:pt-6 space-y-4">
        {/* Header */}
        <header className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">94 → 84 kg 云端工作台</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">{syncStatus}</span>
              </div>
              <h1 className="text-xl font-bold text-slate-900 mt-1">饮食、力量与 1 万步全栈追踪</h1>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold tabular-nums"
              />
              <button
                type="button"
                onClick={() => exportHistoryToExcel(allDailyLogs, allWorkoutSets)}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition"
              >
                导出全量 Excel
              </button>
              {session && (
                <button
                  type="button"
                  onClick={() => supabase?.auth.signOut()}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-medium"
                >
                  退出
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex bg-slate-100 p-1 rounded-xl gap-1">
              {[
                ['diet', '今日饮食'],
                ['workout', '力量与 1 万步'],
                ['trend', '体重趋势与历史'],
              ].map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTab(k)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition ${
                    tab === k ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="text-xs font-medium text-slate-500">
              {selectedDate}（{dayMeta.cn} · {dayMeta.label}）
            </div>
          </div>
        </header>

        {/* TAB 1: DIET */}
        {tab === 'diet' && (
          <div className="space-y-4">
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="inline-flex bg-slate-100 p-1 rounded-xl gap-1">
                  {Object.entries(STAGES).map(([k, v]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        saveProfile({ current_stage: k });
                        saveDailyLog({ stage: k });
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                        (currentLog.stage || profile.current_stage) === k ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      {v.name.split('（')[0]}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-500">今日晨重</span>
                  <input
                    type="number"
                    step="0.1"
                    value={currentLog.morning_weight_kg ?? ''}
                    onChange={(e) => saveDailyLog({ morning_weight_kg: e.target.value })}
                    placeholder="94.0"
                    className="w-20 px-2 py-1 rounded-lg border border-slate-200 font-semibold tabular-nums"
                  />
                  <span className="text-slate-400">kg</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-xs text-slate-500">热量</div>
                  <div className="text-lg font-bold tabular-nums">{computedTotals.kcal} <span className="text-xs font-normal text-slate-400">/ {target.kcal}</span></div>
                </div>
                <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100">
                  <div className="text-xs text-blue-700">蛋白质</div>
                  <div className="text-lg font-bold tabular-nums text-blue-950">{computedTotals.p} <span className="text-xs font-normal text-blue-500">/ {target.p}g</span></div>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
                  <div className="text-xs text-emerald-700">碳水</div>
                  <div className="text-lg font-bold tabular-nums text-emerald-950">{computedTotals.c} <span className="text-xs font-normal text-emerald-500">/ {target.c}g</span></div>
                </div>
                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-100">
                  <div className="text-xs text-amber-700">脂肪</div>
                  <div className="text-lg font-bold tabular-nums text-amber-950">{computedTotals.f} <span className="text-xs font-normal text-amber-600">/ {target.f}g</span></div>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-4">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={Boolean(currentLog.skin_off)} onChange={(e) => saveDailyLog({ skin_off: e.target.checked })} />
                    <span>鸡腿均去皮</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={Boolean(currentLog.water_ok)} onChange={(e) => saveDailyLog({ water_ok: e.target.checked })} />
                    <span>饮水 ≥ 2.5L</span>
                  </label>
                </div>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => saveDailyLog({ extras: [...(currentLog.extras || []), { id: Date.now(), name: '额外蛋白粉 1 勺', p: 25, c: 3, f: 1 }] })} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold">+1 勺蛋白粉</button>
                  <button type="button" onClick={() => saveDailyLog({ extras: [...(currentLog.extras || []), { id: Date.now(), name: '额外香蕉 1 根', p: 1, c: 28, f: 0 }] })} className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 font-semibold">+1 根香蕉</button>
                </div>
              </div>
            </section>

            {meals.map((m) => {
              const done = Boolean(currentLog.meals_done?.[m.id]);
              return (
                <section key={m.id} className={`bg-white rounded-2xl border p-4 shadow-sm ${done ? 'border-emerald-300' : 'border-slate-200'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={(e) => saveDailyLog({ meals_done: { ...(currentLog.meals_done || {}), [m.id]: e.target.checked } })}
                      />
                      <span className={`font-bold text-sm sm:text-base ${done ? 'line-through text-slate-400' : 'text-slate-900'}`}>{m.slot}</span>
                    </label>
                    <span className="text-xs sm:text-sm font-bold tabular-nums">{m.kcal} 大卡（蛋{Math.round(m.p)}/碳{Math.round(m.c)}/脂{Math.round(m.f)}）</span>
                  </div>
                  <div className="pl-5 space-y-2">
                    {m.items.map((it, idx) => (
                      <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs border-t border-slate-100 pt-2 first:border-t-0 first:pt-0">
                        {it.swapSlot ? (
                          <select
                            value={it.currentId}
                            onChange={(e) => saveDailyLog({ swaps: { ...(currentLog.swaps || {}), [it.swapSlot]: e.target.value } })}
                            className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-800"
                          >
                            {SWAP_OPTIONS[it.swapSlot].map((o) => (
                              <option key={o.id} value={o.id}>{o.label}</option>
                            ))}
                          </select>
                        ) : (
                          <span className="font-semibold text-slate-800">{it.name}</span>
                        )}
                        <span className="text-slate-500 tabular-nums">{calcKcal(it.p, it.c, it.f)} 大卡 · 蛋{it.p} / 碳{it.c} / 脂{it.f}</span>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* TAB 2: WORKOUT & 10K STEPS */}
        {tab === 'workout' && (
          <div className="space-y-4">
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="text-base font-bold text-slate-900">
                  {dayMeta.type === 'rest' ? '周日 · 完全休息日（免打卡）' : '今日 10,000 步与低冲击有氧补足'}
                </h2>
                {dayMeta.type !== 'rest' && (
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${deficitSteps === 0 || currentLog.cardio_topup_done ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                    {deficitSteps === 0 ? '已满 1 万步' : currentLog.cardio_topup_done ? '已补足有氧' : `差 ${deficitSteps} 步`}
                  </span>
                )}
              </div>
              {dayMeta.type !== 'rest' && (
                <>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="500"
                      value={currentLog.steps || 0}
                      onChange={(e) => saveDailyLog({ steps: Math.max(0, Number(e.target.value || 0)) })}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold tabular-nums"
                    />
                    <button type="button" onClick={() => saveDailyLog({ steps: (currentLog.steps || 0) + 2000 })} className="px-3 py-2 rounded-xl bg-slate-100 text-xs font-semibold">+2000</button>
                    <button type="button" onClick={() => saveDailyLog({ steps: 10000 })} className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">满 1w</button>
                  </div>
                  {deficitSteps > 0 && (
                    <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2">
                      <div>建议补足（三选一）：坡度快走 <strong>{Math.ceil(deficitSteps / 135)} 分钟</strong> / 椭圆机 <strong>{Math.ceil(deficitSteps / 155)} 分钟</strong> / 室内单车 <strong>{Math.ceil(deficitSteps / 140)} 分钟</strong></div>
                      <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                        <input type="checkbox" checked={Boolean(currentLog.cardio_topup_done)} onChange={(e) => saveDailyLog({ cardio_topup_done: e.target.checked })} />
                        <span>已通过低冲击有氧补足今日步数缺口</span>
                      </label>
                    </div>
                  )}
                </>
              )}
            </section>

            {exercises.length > 0 ? (
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 bg-white p-2 rounded-2xl border border-slate-200">
                  {[1, 2, 3, 4].map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => saveProfile({ current_week: w })}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${profile.current_week === w ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}
                    >
                      {WAVE_CONFIG[w].label}
                    </button>
                  ))}
                </div>
                {exercises.map((ex) => (
                  <section key={ex.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-bold text-sm sm:text-base">{ex.name}</h3>
                      <span className="text-xs px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-semibold">{ex.pctText}</span>
                    </div>
                    <div className="space-y-1.5">
                      {Array.from({ length: ex.sets }).map((_, i) => {
                        const row = allWorkoutSets.find(
                          (s) => s.log_date === selectedDate && s.exercise_id === ex.id && s.set_index === i
                        ) || { done: false, weight_kg: ex.defaultKg, reps: ex.reps, rpe: '8' };
                        return (
                          <div key={i} className={`grid grid-cols-12 items-center gap-2 p-2 rounded-xl text-xs ${row.done ? 'bg-emerald-50' : 'bg-slate-50'}`}>
                            <label className="col-span-3 flex items-center gap-1.5 cursor-pointer font-semibold">
                              <input type="checkbox" checked={Boolean(row.done)} onChange={(e) => saveWorkoutSet(ex, i, { done: e.target.checked })} />
                              <span>第{i + 1}组</span>
                            </label>
                            <input type="number" step="2.5" value={row.weight_kg ?? ''} onChange={(e) => saveWorkoutSet(ex, i, { weight_kg: Number(e.target.value) })} className="col-span-4 px-2 py-1 rounded-lg border border-slate-200 bg-white font-semibold tabular-nums" />
                            <input type="text" value={row.reps} onChange={(e) => saveWorkoutSet(ex, i, { reps: e.target.value })} className="col-span-2 px-2 py-1 rounded-lg border border-slate-200 bg-white text-center font-semibold" />
                            <select value={row.rpe} onChange={(e) => saveWorkoutSet(ex, i, { rpe: e.target.value })} className="col-span-3 px-1.5 py-1 rounded-lg border border-slate-200 bg-white">
                              {['7', '7.5', '8', '8.5', '9+'].map((r) => <option key={r} value={r}>RPE {r}</option>)}
                            </select>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 text-sm text-slate-600">
                今天是非力量训练日（{dayMeta.label}），专注恢复与步数即可。
              </div>
            )}
          </div>
        )}

        {/* TAB 3: TRENDS & HISTORY */}
        {tab === 'trend' && (
          <div className="space-y-4">
            <TrendChart dailyLogs={allDailyLogs} />
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 overflow-x-auto">
              <h3 className="text-base font-bold text-slate-900 mb-3">近期云端记录（共 {allDailyLogs.length} 天）</h3>
              <table className="w-full text-xs text-left">
                <thead className="text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="py-2 pr-3">日期</th>
                    <th className="py-2 pr-3">晨重(kg)</th>
                    <th className="py-2 pr-3">热量</th>
                    <th className="py-2 pr-3">蛋/碳/脂</th>
                    <th className="py-2">步数</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {allDailyLogs.slice(0, 14).map((r) => (
                    <tr key={r.log_date} onClick={() => { setSelectedDate(r.log_date); setTab('diet'); }} className="hover:bg-slate-50 cursor-pointer">
                      <td className="py-2 pr-3 font-semibold text-blue-700">{r.log_date}</td>
                      <td className="py-2 pr-3">{r.morning_weight_kg ?? '-'}</td>
                      <td className="py-2 pr-3">{r.total_kcal || 0}</td>
                      <td className="py-2 pr-3">{r.total_protein || 0} / {r.total_carbs || 0} / {r.total_fat || 0}</td>
                      <td className="py-2">{r.steps || 0}</td>
                    </tr>
                  ))}
                  {allDailyLogs.length === 0 && (
                    <tr><td colSpan={5} className="py-4 text-center text-slate-400">暂无记录，切回「今日饮食」勾选即可自动落库</td></tr>
                  )}
                </tbody>
              </table>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
