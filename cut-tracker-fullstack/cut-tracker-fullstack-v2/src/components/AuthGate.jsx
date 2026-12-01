import React, { useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export default function AuthGate({ onDemoMode }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setMsg('');
    const { error } = isSignUp
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) setMsg(error.message);
    else if (isSignUp) setMsg('注册成功！如开启邮箱验证请查收邮件，或直接切换登录。');
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
        <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300">v2.0 专业版 · 94→84 kg</span>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white mt-2">登录你的保力量减脂工作台</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">多端云同步、7 天移动均重、三大项 e1RM 监控与一键导出 Excel。</p>

        {isSupabaseConfigured ? (
          <form onSubmit={handleSubmit} className="mt-5 space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">邮箱</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="you@example.com" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">密码（至少 6 位）</label>
              <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="••••••" />
            </div>
            {msg && <p className="text-xs text-rose-500">{msg}</p>}
            <button disabled={loading} type="submit" className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition">
              {loading ? '处理中...' : isSignUp ? '注册新账号' : '登录云端账号'}
            </button>
            <button type="button" onClick={() => setIsSignUp(!isSignUp)} className="w-full text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 py-1">
              {isSignUp ? '已有账号？切换登录' : '首次使用？点击注册账号'}
            </button>
          </form>
        ) : (
          <div className="mt-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
            未检测到 Supabase 环境变量，可先用本地模式体验。
          </div>
        )}

        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button type="button" onClick={onDemoMode} className="w-full py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition">
            跳过登录，先本地体验
          </button>
        </div>
      </div>
    </div>
  );
}
