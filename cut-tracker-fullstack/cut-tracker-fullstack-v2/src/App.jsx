import React, { useEffect, useMemo, useState } from 'react';
import {
  Utensils, Dumbbell, TrendingUp, BookOpen, Sun, Moon, Download, LogOut,
  ChevronLeft, ChevronRight, Settings2, Copy, Trash2, Plus, CheckCircle2
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import {
  DAYS_META, STAGES, SWAP_OPTIONS, WAVE_CONFIG, DEFAULT_GROCERIES,
  buildMealsForDay, calcKcal, getDayKeyFromDate, getExercisesForDay, getTodayStr, shiftDate
} from './lib/planData';
import { exportHistoryToExcel } from './lib/exportExcel';
import AuthGate from './components/AuthGate';
import CalorieRing from './components/CalorieRing';
import RestTimer from './components/RestTimer';
import TrendChart from './components/TrendChart';
import StrengthChart from './components/StrengthChart';
import ActivityHeatmap from './components/ActivityHeatmap';

const LOCAL_STORE_KEY = 'cut_fullstack_v2_demo';
const THEME_KEY = 'cut_fullstack_theme';
const GROCERY_KEY = 'cut_fullstack_grocery_v2';

export default function App() {
  const [session, setSession] = useState(null);
  const [demoMode, setDemoMode] = useState(!isSupabaseConfigured);
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem(THEME_KEY) === 'dark'; } catch { return false; }
  });
  const [tab, setTab] = useState('diet');
  const [selectedDate, setSelectedDate] = useState(getTodayStr());
  const [show1RM, setShow1RM] = useState(false);
  const [timerTrigger, setTimerTrigger] = useState({ sec: 180, nonce: 0 });
  const [toast, setToast] = useState('');
  const [extraForm, setExtraForm] = useState({ name: '', p: '', c: '', f: '' });
  const [newGrocery, setNewGrocery] = useState('');
  const [groceryState, setGroceryState] = useState(() => {
    try {
      const raw = localStorage.getItem(GROCERY_KEY);
      return raw ? JSON.parse(raw) : { checked: {}, custom: [] };
    } catch { return { checked: {}, custom: [] }; }
  });

  const [profile, setProfile] = useState({
    squat_1rm: 200, bench_1rm: 120, deadlift_1rm: 230,
    step_target: 10000, current_stage: 'p1', current_week: 2,
  });
  const [allDailyLogs, setAllDailyLogs] = useState([]);
  const [allWorkoutSets, setAllWorkoutSets] = useState([]);
  const [syncStatus, setSyncStatus] = useState('已就绪');

  function popToast(msg) {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 2200);
  }

  // Dark mode sync
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch {}
  }, [dark]);

  // Save grocery locally
  useEffect(() => {
    try { localStorage.setItem(GROCERY_KEY, JSON.stringify(groceryState)); } catch {}
  }, [groceryState]);

  // Auth listener
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_ev, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  // Load data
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
      setSyncStatus('同步中...');
      const uid = session.user.id;
      const [{ data: p }, { data: dl }, { data: ws }] = await Promise.all([
        supabase.from('user_profiles').select('*').eq('user_id', uid).maybeSingle(),
        supabase.from('daily_logs').select('*').eq('user_id', uid).order('log_date', { ascending: false }).limit(180),
        supabase.from('workout_sets').select('*').eq('user_id', uid).order('log_date', { ascending: false }).limit(1500),
      ]);
      if (p) setProfile(p);
      else await supabase.from('user_profiles').upsert({ user_id: uid, ...profile });
      if (dl) setAllDailyLogs(dl);
      if (ws) setAllWorkoutSets(ws);
      setSyncStatus('云端已同步');
    })();
  }, [session, demoMode]);

  function persistDemo(nextP, nextD, nextW) {
    try { localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify({ profile: nextP, dailyLogs: nextD, workoutSets: nextW })); } catch {}
  }

  const dayKey = getDayKeyFromDate(selectedDate);
  const dayMeta = DAYS_META[dayKey];
  const currentLog = useMemo(() => {
    return allDailyLogs.find((r) => r.log_date === selectedDate) || {
      log_date: selectedDate, stage: profile.current_stage, day_type: dayMeta.type,
      morning_weight_kg: '', steps: 0, cardio_topup_done: false,
      skin_off: true, water_ok: false, meals_done: {}, swaps: {}, extras: [], notes: '',
    };
  }, [allDailyLogs, selectedDate, profile.current_stage, dayMeta.type]);

  const activeStage = currentLog.stage || profile.current_stage || 'p1';
  const meals = useMemo(() => buildMealsForDay(dayKey, activeStage, currentLog.swaps || {}), [dayKey, activeStage, currentLog.swaps]);
  const target = dayMeta.isTrain ? STAGES[activeStage].train : STAGES[activeStage].rest;

  const totals = useMemo(() => {
    let p = 0, c = 0, f = 0;
    meals.forEach((m) => { if (currentLog.meals_done?.[m.id]) { p += m.p; c += m.c; f += m.f; } });
    (currentLog.extras || []).forEach((x) => { p += Number(x.p || 0); c += Number(x.c || 0); f += Number(x.f || 0); });
    return { p: Math.round(p), c: Math.round(c), f: Math.round(f), kcal: calcKcal(p, c, f) };
  }, [meals, currentLog.meals_done, currentLog.extras]);

  async function saveDailyLog(patchObj) {
    const merged = { ...currentLog, ...patchObj, log_date: selectedDate, day_type: dayMeta.type };
    const mList = buildMealsForDay(dayKey, merged.stage || profile.current_stage, merged.swaps || {});
    let p = 0, c = 0, f = 0;
    mList.forEach((m) => { if (merged.meals_done?.[m.id]) { p += m.p; c += m.c; f += m.f; } });
    (merged.extras || []).forEach((x) => { p += Number(x.p || 0); c += Number(x.c || 0); f += Number(x.f || 0); });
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
    const { error } = await supabase.from('daily_logs').upsert({
      user_id: session.user.id,
      log_date: merged.log_date,
      stage: merged.stage || 'p1',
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
    }, { onConflict: 'user_id,log_date' });
    setSyncStatus(error ? '同步异常' : '云端已同步');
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
      log_date: selectedDate, week_num: profile.current_week, day_key: dayKey,
      exercise_id: ex.id, exercise_name: ex.name, set_index: setIdx,
      weight_kg: ex.defaultKg, reps: ex.reps, rpe: '8', done: false,
    };
    const updated = { ...existing, ...patchObj };
    const nextSets = [
      updated,
      ...allWorkoutSets.filter((s) => !(s.log_date === selectedDate && s.exercise_id === ex.id && s.set_index === setIdx)),
    ];
    setAllWorkoutSets(nextSets);
    if (patchObj.done === true && ex.restSec) {
      setTimerTrigger((prev) => ({ sec: ex.restSec, nonce: prev.nonce + 1 }));
    }

    if (demoMode || !session || !supabase) {
      persistDemo(profile, allDailyLogs, nextSets);
      return;
    }
    await supabase.from('workout_sets').upsert(
      { user_id: session.user.id, ...updated, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,log_date,exercise_id,set_index' }
    );
  }

  function copyYesterdayDiet() {
    const yDate = shiftDate(selectedDate, -1);
    const yLog = allDailyLogs.find((r) => r.log_date === yDate);
    if (!yLog) { popToast('昨天暂无记录可复制'); return; }
    saveDailyLog({ swaps: yLog.swaps || {}, meals_done: yLog.meals_done || {}, extras: yLog.extras || [] });
    popToast('已复制昨日餐单与替换设置');
  }

  if (!session && !demoMode) return <AuthGate onDemoMode={() => setDemoMode(true)} />;

  const exercises = getExercisesForDay(dayKey, { squat: profile.squat_1rm, bench: profile.bench_1rm, deadlift: profile.deadlift_1rm }, profile.current_week);
  const deficitSteps = dayMeta.type === 'rest' ? 0 : Math.max(0, (profile.step_target || 10000) - (currentLog.steps || 0));
  const latestWeightRow = [...allDailyLogs].filter((r) => r.morning_weight_kg).sort((a, b) => b.log_date.localeCompare(a.log_date))[0];
  const latestWeight = latestWeightRow ? Number(latestWeightRow.morning_weight_kg) : 94.0;
  const progressPct = Math.min(100, Math.max(0, Math.round(((94.0 - latestWeight) / 10.0) * 100)));
  const allGroceries = [...DEFAULT_GROCERIES, ...(groceryState.custom || [])];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-24 md:pb-12 transition-colors">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-3 sm:px-5 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0">84</div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-bold truncate">94→84 kg 减脂工作台</h1>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">{syncStatus}</span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">总进度 {progressPct}% · 当前 {latestWeight} kg</div>
            </div>
          </div>

          {/* Desktop Tabs */}
          <nav className="hidden md:flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl gap-1">
            {[
              ['diet', '饮食', Utensils],
              ['workout', '训练与步数', Dumbbell],
              ['trend', '趋势与热力图', TrendingUp],
              ['tools', '替换与采购', BookOpen],
            ].map(([k, label, Icon]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  tab === k ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => { exportHistoryToExcel(allDailyLogs, allWorkoutSets); popToast('已导出全量多表 Excel'); }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
              title="导出 Excel"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Excel</span>
            </button>
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
              title="切换深色/浅色模式"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {session && (
              <button
                type="button"
                onClick={() => supabase?.auth.signOut()}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                title="退出登录"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-3 sm:px-5 pt-4 space-y-4">
        {/* Date Switcher Strip (shown on diet & workout) */}
        {(tab === 'diet' || tab === 'workout') && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-3 py-2.5 flex items-center justify-between gap-2 shadow-xs">
            <button type="button" onClick={() => setSelectedDate((d) => shiftDate(d, -1))} className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 flex-wrap justify-center">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                className="bg-transparent text-sm font-bold tabular-nums focus:outline-none"
              />
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${dayMeta.isTrain ? 'bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300' : dayMeta.type === 'rest' ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
                {dayMeta.cn} · {dayMeta.label}
              </span>
              {selectedDate !== getTodayStr() && (
                <button type="button" onClick={() => setSelectedDate(getTodayStr())} className="text-xs text-blue-600 dark:text-blue-400 font-semibold">回今天</button>
              )}
            </div>
            <button type="button" onClick={() => setSelectedDate((d) => shiftDate(d, 1))} className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ==================== TAB 1: DIET ==================== */}
        {tab === 'diet' && (
          <div className="space-y-4">
            <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="inline-flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl gap-1">
                  {Object.entries(STAGES).map(([k, v]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => { saveProfile({ current_stage: k }); saveDailyLog({ stage: k }); }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${activeStage === k ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs' : 'text-slate-600 dark:text-slate-300'}`}
                    >
                      {v.name}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={copyYesterdayDiet} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold">
                  <Copy className="w-3.5 h-3.5" /> 复制昨日餐单
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-5">
                <CalorieRing eaten={totals.kcal} target={target.kcal} />
                <div className="flex-1 w-full space-y-3">
                  {[
                    ['蛋白质', totals.p, target.p, 'bg-blue-500', 'text-blue-600 dark:text-blue-400'],
                    ['碳水化合物', totals.c, target.c, 'bg-emerald-500', 'text-emerald-600 dark:text-emerald-400'],
                    ['脂肪', totals.f, target.f, totals.f > target.f + 10 ? 'bg-rose-500' : 'bg-amber-500', 'text-amber-600 dark:text-amber-400'],
                  ].map(([name, val, goal, barCls, textCls]) => (
                    <div key={name}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className={`font-semibold ${textCls}`}>{name}</span>
                        <span className="font-bold tabular-nums">{val} <span className="font-normal text-slate-400">/ {goal} g</span></span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full transition-all duration-300 ${barCls}`} style={{ width: `${Math.min(100, Math.round((val / Math.max(1, goal)) * 100))}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-4">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                    <input type="checkbox" checked={Boolean(currentLog.skin_off)} onChange={(e) => saveDailyLog({ skin_off: e.target.checked })} className="rounded text-emerald-600" />
                    <span>鸡腿均去皮</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                    <input type="checkbox" checked={Boolean(currentLog.water_ok)} onChange={(e) => saveDailyLog({ water_ok: e.target.checked })} className="rounded text-blue-600" />
                    <span>饮水 ≥ 2.5 L</span>
                  </label>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 dark:text-slate-400">今日晨重</span>
                  <input
                    type="number"
                    step="0.1"
                    value={currentLog.morning_weight_kg ?? ''}
                    onChange={(e) => saveDailyLog({ morning_weight_kg: e.target.value })}
                    placeholder="94.0"
                    className="w-20 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold tabular-nums text-center"
                  />
                  <span className="text-slate-400">kg</span>
                </div>
              </div>
            </section>

            {/* Meal Cards */}
            {meals.map((m) => {
              const done = Boolean(currentLog.meals_done?.[m.id]);
              return (
                <section key={m.id} className={`bg-white dark:bg-slate-900 rounded-2xl border p-4 shadow-xs transition ${done ? 'border-emerald-300 dark:border-emerald-800' : 'border-slate-200 dark:border-slate-800'}`}>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input type="checkbox" checked={done} onChange={(e) => saveDailyLog({ meals_done: { ...(currentLog.meals_done || {}), [m.id]: e.target.checked } })} className="w-4 h-4 rounded text-emerald-600" />
                      <span className={`font-bold text-sm sm:text-base ${done ? 'line-through text-slate-400' : ''}`}>{m.slot}</span>
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">{m.tag}</span>
                    </label>
                    <span className="text-xs sm:text-sm font-bold tabular-nums">{m.kcal} 大卡</span>
                  </div>
                  <div className="pl-1 sm:pl-6 space-y-2">
                    {m.items.map((it, idx) => (
                      <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs border-t border-slate-100 dark:border-slate-800 pt-2 first:border-t-0 first:pt-0">
                        {it.swapSlot ? (
                          <select
                            value={it.currentId}
                            onChange={(e) => saveDailyLog({ swaps: { ...(currentLog.swaps || {}), [it.swapSlot]: e.target.value } })}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold max-w-full"
                          >
                            {SWAP_OPTIONS[it.swapSlot].map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                          </select>
                        ) : (
                          <span className="font-semibold">{it.name}</span>
                        )}
                        <span className="text-slate-500 dark:text-slate-400 tabular-nums">{calcKcal(it.p, it.c, it.f)} 大卡 · 蛋{it.p} / 碳{it.c} / 脂{it.f}</span>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}

            {/* Quick Extra Add */}
            <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold">快速加餐（香蕉加碳 / 蛋白粉兜底）</span>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => { saveDailyLog({ extras: [...(currentLog.extras || []), { id: Date.now(), name: '乳清蛋白粉 1 勺', p: 25, c: 3, f: 1 }] }); popToast('+1 勺蛋白粉'); }} className="px-2.5 py-1 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-semibold">+1 勺蛋白粉</button>
                  <button type="button" onClick={() => { saveDailyLog({ extras: [...(currentLog.extras || []), { id: Date.now(), name: '香蕉 1 根 (120g)', p: 1, c: 28, f: 0 }] }); popToast('+1 根香蕉'); }} className="px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-xs font-semibold">+1 根香蕉</button>
                </div>
              </div>
              <div className="grid grid-cols-12 gap-2">
                <input value={extraForm.name} onChange={(e) => setExtraForm({ ...extraForm, name: e.target.value })} placeholder="自定义食物名" className="col-span-12 sm:col-span-5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
                <input type="number" value={extraForm.p} onChange={(e) => setExtraForm({ ...extraForm, p: e.target.value })} placeholder="蛋g" className="col-span-3 sm:col-span-2 px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs tabular-nums" />
                <input type="number" value={extraForm.c} onChange={(e) => setExtraForm({ ...extraForm, c: e.target.value })} placeholder="碳g" className="col-span-3 sm:col-span-2 px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs tabular-nums" />
                <input type="number" value={extraForm.f} onChange={(e) => setExtraForm({ ...extraForm, f: e.target.value })} placeholder="脂g" className="col-span-3 sm:col-span-2 px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs tabular-nums" />
                <button
                  type="button"
                  onClick={() => {
                    if (!extraForm.name.trim()) return;
                    saveDailyLog({ extras: [...(currentLog.extras || []), { id: Date.now(), name: extraForm.name.trim(), p: Number(extraForm.p || 0), c: Number(extraForm.c || 0), f: Number(extraForm.f || 0) }] });
                    setExtraForm({ name: '', p: '', c: '', f: '' });
                  }}
                  className="col-span-3 sm:col-span-1 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold flex items-center justify-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {(currentLog.extras || []).length > 0 && (
                <div className="space-y-1.5">
                  {currentLog.extras.map((x) => (
                    <div key={x.id} className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs">
                      <span><strong>{x.name}</strong> <span className="text-slate-500 ml-1 tabular-nums">{calcKcal(x.p, x.c, x.f)}大卡 (蛋{x.p}/碳{x.c}/脂{x.f})</span></span>
                      <button type="button" onClick={() => saveDailyLog({ extras: currentLog.extras.filter((i) => i.id !== x.id) })} className="text-rose-500 p-1"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ==================== TAB 2: WORKOUT & 10K STEPS ==================== */}
        {tab === 'workout' && (
          <div className="space-y-4">
            <RestTimer triggerSec={timerTrigger.sec} triggerNonce={timerTrigger.nonce} />

            {/* 10k Step Card */}
            <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-4">
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="text-sm sm:text-base font-bold">{dayMeta.type === 'rest' ? '周日 · 完全休息日（免打卡）' : '今日 10,000 步与有氧补足'}</h2>
                {dayMeta.type !== 'rest' && (
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${deficitSteps === 0 || currentLog.cardio_topup_done ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300' : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'}`}>
                    {deficitSteps === 0 ? '已满 1 万步' : currentLog.cardio_topup_done ? '已补足有氧' : `差 ${deficitSteps} 步`}
                  </span>
                )}
              </div>
              {dayMeta.type === 'rest' ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">今天彻底放松、睡足 7.5–8 小时，让深蹲与硬拉后的神经与关节满血恢复。</p>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <input type="number" step="500" value={currentLog.steps || 0} onChange={(e) => saveDailyLog({ steps: Math.max(0, Number(e.target.value || 0)) })} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold tabular-nums" />
                    <button type="button" onClick={() => saveDailyLog({ steps: (currentLog.steps || 0) + 2000 })} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold">+2000</button>
                    <button type="button" onClick={() => saveDailyLog({ steps: 10000 })} className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">满 1w</button>
                  </div>
                  {deficitSteps > 0 && (
                    <div className="mt-3 p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs space-y-2">
                      <div>低冲击补足（三选一）：坡度快走 <strong>{Math.ceil(deficitSteps / 135)} 分钟</strong> · 椭圆机 <strong>{Math.ceil(deficitSteps / 155)} 分钟</strong> · 单车 <strong>{Math.ceil(deficitSteps / 140)} 分钟</strong></div>
                      <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                        <input type="checkbox" checked={Boolean(currentLog.cardio_topup_done)} onChange={(e) => saveDailyLog({ cardio_topup_done: e.target.checked })} />
                        <span>已通过低冲击有氧补足缺口</span>
                      </label>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* Wave & 1RM Controls */}
            <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {[1, 2, 3, 4].map((w) => (
                    <button key={w} type="button" onClick={() => saveProfile({ current_week: w })} className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap ${profile.current_week === w ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
                      {WAVE_CONFIG[w].label}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => setShow1RM((s) => !s)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold">
                  <Settings2 className="w-3.5 h-3.5" /> 1RM {profile.squat_1rm}/{profile.bench_1rm}/{profile.deadlift_1rm}
                </button>
              </div>
              {show1RM && (
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  {[['squat_1rm', '深蹲 1RM'], ['bench_1rm', '卧推 1RM'], ['deadlift_1rm', '硬拉 1RM']].map(([k, lbl]) => (
                    <div key={k}>
                      <label className="block text-slate-500 mb-1">{lbl} (kg)</label>
                      <input type="number" step="2.5" value={profile[k]} onChange={(e) => saveProfile({ [k]: Number(e.target.value || 0) })} className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold tabular-nums" />
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Exercises */}
            {exercises.length > 0 ? exercises.map((ex) => {
              let hasHighRpe = false;
              return (
                <section key={ex.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
                  <div className="flex items-center justify-between mb-2.5">
                    <h3 className="font-bold text-sm sm:text-base">{ex.name}</h3>
                    <span className="text-xs px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-semibold">{ex.pctText}</span>
                  </div>
                  <div className="space-y-1.5">
                    {Array.from({ length: ex.sets }).map((_, i) => {
                      const row = allWorkoutSets.find((s) => s.log_date === selectedDate && s.exercise_id === ex.id && s.set_index === i) || {
                        done: false, weight_kg: ex.defaultKg, reps: ex.reps, rpe: '8',
                      };
                      if (row.rpe === '9+') hasHighRpe = true;
                      return (
                        <div key={i} className={`grid grid-cols-12 items-center gap-2 p-2 rounded-xl text-xs ${row.done ? 'bg-emerald-50 dark:bg-emerald-950/40' : 'bg-slate-50 dark:bg-slate-800/60'}`}>
                          <label className="col-span-3 flex items-center gap-1.5 cursor-pointer font-semibold">
                            <input type="checkbox" checked={Boolean(row.done)} onChange={(e) => saveWorkoutSet(ex, i, { done: e.target.checked })} className="w-4 h-4 rounded text-emerald-600" />
                            <span>第{i + 1}组</span>
                          </label>
                          <input type="number" step="2.5" value={row.weight_kg ?? ''} onChange={(e) => saveWorkoutSet(ex, i, { weight_kg: Number(e.target.value) })} className="col-span-4 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold tabular-nums" />
                          <input type="text" value={row.reps} onChange={(e) => saveWorkoutSet(ex, i, { reps: e.target.value })} className="col-span-2 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-center font-bold" />
                          <select value={row.rpe} onChange={(e) => saveWorkoutSet(ex, i, { rpe: e.target.value })} className="col-span-3 px-1.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                            {['7', '7.5', '8', '8.5', '9+'].map((r) => <option key={r} value={r}>RPE {r}</option>)}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                  {hasHighRpe && (
                    <div className="mt-2.5 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 font-medium">
                      RPE 9+ 熔断提示：减脂期若状态偏低，后续退阶组建议降重 5%–7.5% 完成，保动作质量与次日恢复。
                    </div>
                  )}
                </section>
              );
            }) : (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 text-sm text-slate-500">
                今天是非力量日（{dayMeta.label}），专注恢复和日常步数即可。
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 3: TRENDS & HEATMAP ==================== */}
        {tab === 'trend' && (
          <div className="space-y-4">
            <TrendChart dailyLogs={allDailyLogs} />
            <StrengthChart workoutSets={allWorkoutSets} />
            <ActivityHeatmap dailyLogs={allDailyLogs} onSelectDate={(d) => { setSelectedDate(d); setTab('diet'); }} />
          </div>
        )}

        {/* ==================== TAB 4: SWAPS & GROCERY ==================== */}
        {tab === 'tools' && (
          <div className="space-y-4">
            <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
              <h2 className="text-base font-bold">权威营养学等价替换速查</h2>
              <div className="space-y-2 text-xs">
                <div className="font-bold text-emerald-600 dark:text-emerald-400">主食碳水（每份约 50 g 碳水 · 230 大卡）</div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong>默认白馒头 1 个 (105g)</strong> ≈ 熟米饭 190g ≈ 蒸红薯 240g ≈ 蒸土豆 290g ≈ 纯燕麦 75g ≈ 全麦吐司 2.5 片 ≈ 香蕉 2 根
                </p>
                <div className="font-bold text-blue-600 dark:text-blue-400 pt-2">优质蛋白（每份约 25 g 蛋白）</div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong>默认去皮卤鸡腿 100g 净肉</strong> ≈ 熟卤牛腱 90g ≈ 熟鸡胸肉 85g ≈ 虾仁/巴沙鱼生重 135g ≈ 乳清蛋白粉 1 勺 ≈ 全蛋 4 个
                </p>
                <div className="font-bold text-amber-600 dark:text-amber-400 pt-2">低卡蔬菜（每 300 g 直接等重平替）</div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong>默认水煮西兰花 300g</strong> ≈ 芦笋 / 四季豆 / 油麦菜 / 菠菜 / 菜心 / 西葫芦 / 免洗生菜 / 黄瓜 / 圣女果
                </p>
              </div>
            </section>

            <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">本周精简采购清单</h2>
                <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                  {allGroceries.filter((g) => groceryState.checked[g.id]).length} / {allGroceries.length}
                </span>
              </div>
              <div className="space-y-2">
                {allGroceries.map((g) => {
                  const ck = Boolean(groceryState.checked[g.id]);
                  return (
                    <label key={g.id} className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer text-xs sm:text-sm ${ck ? 'bg-slate-50 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-800' : 'border-slate-200 dark:border-slate-700'}`}>
                      <input type="checkbox" checked={ck} onChange={(e) => setGroceryState({ ...groceryState, checked: { ...groceryState.checked, [g.id]: e.target.checked } })} className="mt-0.5 rounded text-emerald-600" />
                      <div>
                        <div className={`font-semibold ${ck ? 'line-through text-slate-400' : ''}`}>{g.label}</div>
                        {g.note && <div className="text-xs text-slate-500">{g.note}</div>}
                      </div>
                    </label>
                  );
                })}
              </div>
              <div className="flex gap-2 pt-2">
                <input value={newGrocery} onChange={(e) => setNewGrocery(e.target.value)} placeholder="补充想买的食材..." className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
                <button
                  type="button"
                  onClick={() => {
                    if (!newGrocery.trim()) return;
                    setGroceryState({ ...groceryState, custom: [...(groceryState.custom || []), { id: `cg_${Date.now()}`, label: newGrocery.trim(), note: '自定义', cat: '其他' }] });
                    setNewGrocery('');
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                >
                  加入
                </button>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 py-1.5">
        {[
          ['diet', '饮食', Utensils],
          ['workout', '训练', Dumbbell],
          ['trend', '趋势', TrendingUp],
          ['tools', '替换', BookOpen],
        ].map(([k, label, Icon]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`flex flex-col items-center justify-center py-1 text-[11px] font-semibold transition ${tab === k ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`}
          >
            <Icon className="w-5 h-5 mb-0.5" />
            {label}
          </button>
        ))}
      </nav>

      {/* Toast */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-1.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold px-4 py-2 rounded-xl shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600" />
          {toast}
        </div>
      )}
    </div>
  );
}
