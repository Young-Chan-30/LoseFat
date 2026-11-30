-- =====================================================================
-- 94 -> 84 kg 保力量减脂全栈工作台 · Supabase PostgreSQL 建表脚本
-- 使用方法：在 Supabase 控制台 -> SQL Editor 中新建查询，粘贴全部内容点击 Run
-- =====================================================================

-- 1. 用户基础配置与三大项 1RM 表
create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  height_cm integer not null default 175,
  start_weight_kg numeric(5,2) not null default 94.0,
  phase1_target_kg numeric(5,2) not null default 89.0,
  phase2_target_kg numeric(5,2) not null default 84.0,
  squat_1rm numeric(5,1) not null default 200.0,
  bench_1rm numeric(5,1) not null default 120.0,
  deadlift_1rm numeric(5,1) not null default 230.0,
  step_target integer not null default 10000,
  current_stage text not null default 'p1' check (current_stage in ('p1', 'break', 'p2')),
  current_week integer not null default 2 check (current_week between 1 and 4),
  updated_at timestamptz not null default now()
);

-- 2. 按真实日期存储的每日饮食、晨重与步数表（支持 21 周无限历史记录）
create table if not exists public.daily_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  stage text not null default 'p1',
  day_type text not null default 'training' check (day_type in ('training', 'recovery', 'rest')),
  morning_weight_kg numeric(5,2),
  steps integer not null default 0,
  cardio_topup_done boolean not null default false,
  skin_off boolean not null default true,
  water_ok boolean not null default false,
  meals_done jsonb not null default '{}'::jsonb,
  swaps jsonb not null default '{}'::jsonb,
  extras jsonb not null default '[]'::jsonb,
  total_kcal integer not null default 0,
  total_protein numeric(5,1) not null default 0,
  total_carbs numeric(5,1) not null default 0,
  total_fat numeric(5,1) not null default 0,
  notes text default '',
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);

-- 3. 按真实日期存储的力量训练逐组明细表
create table if not exists public.workout_sets (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  week_num integer not null default 2,
  day_key text not null,
  exercise_id text not null,
  exercise_name text not null,
  set_index integer not null,
  weight_kg numeric(5,1),
  reps text not null default '',
  rpe text not null default '8',
  done boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (user_id, log_date, exercise_id, set_index)
);

-- 开启行级安全策略（RLS），确保每个账号只能读写自己的数据
alter table public.user_profiles enable row level security;
alter table public.daily_logs enable row level security;
alter table public.workout_sets enable row level security;

create policy "Users manage own profile"
  on public.user_profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own daily_logs"
  on public.daily_logs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own workout_sets"
  on public.workout_sets for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 常用查询索引（按日期拉取趋势与导出 Excel 更快）
create index if not exists idx_daily_logs_user_date on public.daily_logs (user_id, log_date desc);
create index if not exists idx_workout_sets_user_date on public.workout_sets (user_id, log_date desc);
