export function calcKcal(p, c, f) {
  return Math.round(p * 4 + c * 4 + f * 9);
}

export function roundPlate(kg) {
  return Math.round(kg / 2.5) * 2.5;
}

export function getDayKeyFromDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][dt.getDay()];
}

export function shiftDate(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const DAYS_META = {
  mon: { cn: '周一', label: '下肢 A · 深蹲主项', isTrain: true, type: 'training' },
  tue: { cn: '周二', label: '上肢 A · 卧推主项', isTrain: true, type: 'training' },
  wed: { cn: '周三', label: '主动恢复 · 1 万步', isTrain: false, type: 'recovery' },
  thu: { cn: '周四', label: '下肢 B · 硬拉主项', isTrain: true, type: 'training' },
  fri: { cn: '周五', label: '上肢 B · 卧推变式', isTrain: true, type: 'training' },
  sat: { cn: '周六', label: '主动恢复 · 1 万步', isTrain: false, type: 'recovery' },
  sun: { cn: '周日', label: '完全休息日', isTrain: false, type: 'rest' },
};

export const STAGES = {
  p1: { name: '第一阶段 94→89', train: { kcal: 2550, p: 190, c: 295, f: 66 }, rest: { kcal: 2100, p: 185, c: 190, f: 65 } },
  break: { name: '巩固期 89 kg', train: { kcal: 2750, p: 190, c: 345, f: 66 }, rest: { kcal: 2650, p: 190, c: 320, f: 66 } },
  p2: { name: '第二阶段 89→84', train: { kcal: 2350, p: 190, c: 255, f: 62 }, rest: { kcal: 2000, p: 185, c: 170, f: 62 } },
};

export const SWAP_OPTIONS = {
  bf_carb: [
    { id: 'mantou_1', label: '白馒头 1 个（105 g）', p: 7.4, c: 49.4, f: 1.1 },
    { id: 'oats_65', label: '纯燕麦片 65 g（干重）', p: 8.5, c: 44.0, f: 4.5 },
    { id: 'toast_2', label: '全麦吐司 2 片（90 g）', p: 9.0, c: 42.0, f: 3.0 },
    { id: 'sweet_220', label: '蒸红薯 220 g（熟重）', p: 3.5, c: 49.0, f: 0.4 },
  ],
  bf_milk: [
    { id: 'milk_whole', label: '普通纯牛奶 1 盒（200 ml · 1.6元）', p: 6.4, c: 9.6, f: 7.0 },
    { id: 'milk_skim', label: '高蛋白脱脂奶 1 盒（200 ml · 3元）', p: 8.0, c: 11.2, f: 0.8 },
    { id: 'soy_300', label: '无糖豆浆 300 ml', p: 9.0, c: 4.5, f: 4.8 },
  ],
  lunch_carb_train: [
    { id: 'rice_280', label: '食堂熟米饭 280 g（标准大碗）', p: 7.3, c: 72.8, f: 0.8 },
    { id: 'multigrain_280', label: '杂粮熟米饭 280 g', p: 8.5, c: 68.0, f: 1.5 },
    { id: 'noodle_300', label: '清汤面条/米粉 300 g', p: 8.0, c: 72.0, f: 1.0 },
  ],
  lunch_carb_rest: [
    { id: 'rice_180', label: '食堂熟米饭 180 g（约 2/3 碗）', p: 4.7, c: 46.8, f: 0.5 },
    { id: 'mantou_1r', label: '白馒头 1 个（105 g）', p: 7.4, c: 49.4, f: 1.1 },
    { id: 'potato_250', label: '蒸土豆 250 g', p: 5.0, c: 43.0, f: 0.3 },
  ],
  lunch_meat: [
    { id: 'leg_big', label: '食堂大鸡腿 1 个（去皮净肉 150 g）', p: 37.5, c: 0, f: 8.3 },
    { id: 'beef_140', label: '瘦卤牛腱 140 g（熟重）', p: 38.0, c: 1.5, f: 6.5 },
    { id: 'breast_130', label: '烤/煎去皮鸡胸肉 130 g（熟重）', p: 40.0, c: 0, f: 4.0 },
    { id: 'fish_190', label: '清蒸鱼/巴沙鱼 190 g（熟重）', p: 36.0, c: 0, f: 5.5 },
  ],
  dinner_carb_train: [
    { id: 'mantou_2', label: '白馒头 2 个（210 g）', p: 14.7, c: 98.7, f: 2.1 },
    { id: 'mantou_1_ban', label: '白馒头 1 个（105 g）+ 练后香蕉 1 根', p: 8.4, c: 77.4, f: 1.1 },
    { id: 'rice_350', label: '熟米饭 350 g（约 150 g 生米）', p: 9.1, c: 91.0, f: 1.1 },
    { id: 'sweet_400', label: '蒸红薯 400 g', p: 6.4, c: 88.0, f: 0.8 },
  ],
  dinner_carb_rest: [
    { id: 'mantou_1d', label: '白馒头 1 个（105 g）', p: 7.4, c: 49.4, f: 1.1 },
    { id: 'rice_180d', label: '熟米饭 180 g', p: 4.7, c: 46.8, f: 0.5 },
    { id: 'sweet_230d', label: '蒸红薯 230 g', p: 3.7, c: 50.6, f: 0.5 },
  ],
  dinner_meat: [
    { id: 'braised_leg_3', label: '卤鸡腿 3 个（去皮净肉 230 g / 带骨约 340 g）', p: 57.5, c: 0, f: 12.7 },
    { id: 'braised_beef_210', label: '卤牛腱 210 g（熟重）', p: 57.0, c: 2.0, f: 10.0 },
    { id: 'roast_chicken_200', label: '烤去皮鸡胸/鸡腿肉 200 g（熟重）', p: 58.0, c: 2.0, f: 8.5 },
    { id: 'shrimp_fish_280', label: '蒜香虾仁+巴沙鱼 280 g（生重）', p: 55.0, c: 2.0, f: 5.0 },
  ],
  dinner_veg: [
    { id: 'broccoli_300', label: '水煮西兰花 300 g', p: 8.4, c: 18.0, f: 1.2 },
    { id: 'asparagus_300', label: '焯水芦笋/四季豆 300 g', p: 6.6, c: 12.0, f: 0.6 },
    { id: 'greens_300', label: '白灼油麦菜/菠菜/菜心 300 g', p: 6.0, c: 9.0, f: 0.9 },
    { id: 'raw_veg_350', label: '免洗生菜+黄瓜+圣女果 350 g', p: 3.5, c: 12.0, f: 0.7 },
  ],
};

export const DEFAULT_GROCERIES = [
  { id: 'g1', label: '琵琶鸡腿 21 个（约 3.0 kg）', note: '供 7 天晚餐每晚 3 个，吃前去皮', cat: '优质蛋白' },
  { id: 'g2', label: '鲜鸡蛋 28–30 个', note: '每天早餐 4 个全蛋，白水煮最省油', cat: '优质蛋白' },
  { id: 'g3', label: '乳清蛋白粉 1 罐（常备）', note: '每天 1 勺，鸡腿偏小时多冲 1 勺兜底', cat: '优质蛋白' },
  { id: 'g4', label: '普通纯牛奶 200 ml × 7 盒（1.6元款）', note: '早餐固定 1 盒，性价比最高', cat: '乳制品与调味' },
  { id: 'g5', label: '白馒头 18–20 个（约 105 g/个）', note: '覆盖 7 天早餐 + 4 天练后 2 个 + 3 天休息 1 个', cat: '主食碳水' },
  { id: 'g6', label: '香蕉 4–6 根（中大号）', note: '4 个训练日练前 1 小时固定 1 根', cat: '主食碳水' },
  { id: 'g7', label: '西兰花 / 芦笋 / 油麦菜 2.5 kg', note: '每晚水煮 300–350 g，可配圣女果黄瓜', cat: '蔬菜水果' },
  { id: 'g8', label: '无糖生抽 / 卤料包 / 黑胡椒 / 油醋汁', note: '水煮菜和去皮卤鸡腿低卡提味', cat: '乳制品与调味' },
];

export function buildMealsForDay(dayKey, stageKey, swaps = {}) {
  const isTrain = DAYS_META[dayKey]?.isTrain ?? true;
  const pick = (slot, fallbackIdx = 0) => {
    const list = SWAP_OPTIONS[slot];
    const id = swaps[slot];
    return list.find((x) => x.id === id) || list[fallbackIdx] || list[0];
  };

  const bfCarb = pick('bf_carb', 0);
  const bfMilk = pick('bf_milk', 0);
  const lunchCarbSlot = isTrain || stageKey === 'break' ? 'lunch_carb_train' : 'lunch_carb_rest';
  const lunchCarb = pick(lunchCarbSlot, 0);
  const lunchMeat = pick('lunch_meat', 0);
  const dinnerCarbSlot = isTrain || stageKey === 'break' ? 'dinner_carb_train' : 'dinner_carb_rest';
  const dinnerCarb = pick(dinnerCarbSlot, isTrain && stageKey === 'p2' ? 1 : 0);
  const dinnerMeat = pick('dinner_meat', 0);
  const dinnerVeg = pick('dinner_veg', 0);
  const needBanana = isTrain || stageKey === 'break';

  const raw = [
    {
      id: 'breakfast',
      slot: '早餐 · 08:00',
      tag: '固定基础',
      items: [
        { name: bfCarb.label, swapSlot: 'bf_carb', currentId: bfCarb.id, p: bfCarb.p, c: bfCarb.c, f: bfCarb.f },
        { name: '全蛋 4 个（约 220 g，不扔蛋黄）', swapSlot: null, p: 26, c: 2, f: 20 },
        { name: bfMilk.label, swapSlot: 'bf_milk', currentId: bfMilk.id, p: bfMilk.p, c: bfMilk.c, f: bfMilk.f },
      ],
    },
    {
      id: 'lunch',
      slot: '午餐 · 12:30',
      tag: '食堂/外食',
      items: [
        { name: lunchCarb.label, swapSlot: lunchCarbSlot, currentId: lunchCarb.id, p: lunchCarb.p, c: lunchCarb.c, f: lunchCarb.f },
        { name: lunchMeat.label, swapSlot: 'lunch_meat', currentId: lunchMeat.id, p: lunchMeat.p, c: lunchMeat.c, f: lunchMeat.f },
        { name: '食堂素菜 150–200 g（含炒菜油约 12 g）', swapSlot: null, p: 3, c: 10, f: 12 },
      ],
    },
    {
      id: 'snack',
      slot: isTrain ? '练前加餐 · 练前 1h' : '下午加餐 · 16:00',
      tag: '加餐补给',
      items: [
        ...(needBanana ? [{ name: '香蕉 1 根（去皮约 120 g）', swapSlot: null, p: 1, c: 28, f: 0 }] : []),
        { name: '乳清蛋白粉 1 勺（约 30 g）', swapSlot: null, p: 25, c: 3, f: 1 },
      ],
    },
    {
      id: 'dinner',
      slot: isTrain ? '练后晚餐 · 练后 2h' : '晚餐 · 19:00',
      tag: '高蛋白自制',
      items: [
        { name: dinnerCarb.label, swapSlot: dinnerCarbSlot, currentId: dinnerCarb.id, p: dinnerCarb.p, c: dinnerCarb.c, f: dinnerCarb.f },
        { name: dinnerMeat.label, swapSlot: 'dinner_meat', currentId: dinnerMeat.id, p: dinnerMeat.p, c: dinnerMeat.c, f: dinnerMeat.f },
        { name: dinnerVeg.label, swapSlot: 'dinner_veg', currentId: dinnerVeg.id, p: dinnerVeg.p, c: dinnerVeg.c, f: dinnerVeg.f },
      ],
    },
  ];

  return raw.map((m) => {
    const p = Math.round(m.items.reduce((s, x) => s + x.p, 0) * 10) / 10;
    const c = Math.round(m.items.reduce((s, x) => s + x.c, 0) * 10) / 10;
    const f = Math.round(m.items.reduce((s, x) => s + x.f, 0) * 10) / 10;
    return { ...m, p, c, f, kcal: calcKcal(p, c, f) };
  });
}

export const WAVE_CONFIG = {
  1: { label: '第1周 · 82.5%', topPct: 0.825, topReps: '3', deload: false },
  2: { label: '第2周 · 85%', topPct: 0.85, topReps: '3', deload: false },
  3: { label: '第3周 · 87.5%', topPct: 0.875, topReps: '2–3', deload: false },
  4: { label: '第4周 · 减载', topPct: 0.725, topReps: '3', deload: true },
};

export function getExercisesForDay(dayKey, oneRM, week = 2) {
  const w = WAVE_CONFIG[week] || WAVE_CONFIG[2];
  const d = w.deload;
  const map = {
    mon: [
      { id: 'm1', lift: 'squat', name: d ? '杠铃深蹲（减载）' : '杠铃深蹲（顶组）', sets: d ? 3 : 1, reps: w.topReps, defaultKg: roundPlate(oneRM.squat * w.topPct), pctText: `${Math.round(w.topPct * 1000) / 10}% 1RM`, restSec: 240 },
      ...(d ? [] : [{ id: 'm2', lift: 'squat', name: '杠铃深蹲（退阶组）', sets: 3, reps: '5', defaultKg: roundPlate(oneRM.squat * 0.75), pctText: '75% 1RM', restSec: 180 }]),
      { id: 'm3', name: '杠铃罗马尼亚硬拉', sets: d ? 2 : 3, reps: '8', defaultKg: roundPlate(oneRM.deadlift * 0.55), pctText: 'RPE 7.5–8', restSec: 150 },
      { id: 'm4', name: '腿举 / 哈克机深蹲', sets: d ? 2 : 3, reps: '10', defaultKg: 120, pctText: 'RPE 8', restSec: 120 },
      { id: 'm5', name: '绳索跪姿卷腹', sets: d ? 2 : 3, reps: '12–15', defaultKg: 30, pctText: '核心稳定', restSec: 60 },
    ],
    tue: [
      { id: 't1', lift: 'bench', name: d ? '杠铃卧推（减载）' : '杠铃卧推（顶组）', sets: d ? 3 : 1, reps: w.topReps, defaultKg: roundPlate(oneRM.bench * w.topPct), pctText: `${Math.round(w.topPct * 1000) / 10}% 1RM`, restSec: 240 },
      ...(d ? [] : [{ id: 't2', lift: 'bench', name: '杠铃卧推（退阶组）', sets: 3, reps: '5', defaultKg: roundPlate(oneRM.bench * 0.775), pctText: '77.5% 1RM', restSec: 180 }]),
      { id: 't3', name: '引体向上（负重）', sets: d ? 2 : 4, reps: '6–8', defaultKg: 10, pctText: 'RPE 8', restSec: 120 },
      { id: 't4', name: '上斜哑铃卧推', sets: d ? 2 : 3, reps: '8–10', defaultKg: 35, pctText: 'RPE 8', restSec: 120 },
      { id: 't5', name: '坐姿划船', sets: d ? 2 : 3, reps: '10–12', defaultKg: 60, pctText: 'RPE 8', restSec: 90 },
      { id: 't6', name: '侧平举 + 直杆绳索下压', sets: d ? 2 : 3, reps: '12–15', defaultKg: 12.5, pctText: '超级组', restSec: 60 },
    ],
    thu: [
      { id: 'h1', lift: 'deadlift', name: d ? '硬拉（减载）' : '硬拉（顶组）', sets: d ? 3 : 1, reps: w.topReps, defaultKg: roundPlate(oneRM.deadlift * w.topPct), pctText: `${Math.round(w.topPct * 1000) / 10}% 1RM`, restSec: 240 },
      ...(d ? [] : [{ id: 'h2', lift: 'deadlift', name: '硬拉（退阶组）', sets: 2, reps: '4', defaultKg: roundPlate(oneRM.deadlift * 0.775), pctText: '77.5% 1RM', restSec: 180 }]),
      { id: 'h3', name: '杠铃深蹲（暂停保底）', sets: d ? 2 : 3, reps: '5', defaultKg: roundPlate(oneRM.squat * 0.675), pctText: '67.5% 1RM', restSec: 150 },
      { id: 'h4', name: '坐姿腿弯举', sets: d ? 2 : 3, reps: '10–12', defaultKg: 50, pctText: 'RPE 8.5', restSec: 90 },
      { id: 'h5', name: '绳索跪姿卷腹', sets: d ? 2 : 3, reps: '12–15', defaultKg: 30, pctText: '核心稳定', restSec: 60 },
    ],
    fri: [
      { id: 'f1', lift: 'bench', name: '暂停卧推（触胸 2 秒）', sets: d ? 2 : 3, reps: '4', defaultKg: roundPlate(oneRM.bench * 0.75), pctText: '75% 1RM', restSec: 180 },
      { id: 'f2', name: '坐姿杠铃推举', sets: d ? 2 : 3, reps: '6–8', defaultKg: 60, pctText: 'RPE 8', restSec: 120 },
      { id: 'f3', name: '哑铃划船', sets: d ? 2 : 3, reps: '8–10', defaultKg: 35, pctText: 'RPE 8', restSec: 90 },
      { id: 'f4', name: '双杠臂屈伸', sets: d ? 2 : 3, reps: '10–12', defaultKg: 0, pctText: '自重/负重', restSec: 90 },
      { id: 'f5', name: '面拉 + 哑铃弯举', sets: d ? 2 : 3, reps: '12–15', defaultKg: 25, pctText: '超级组', restSec: 60 },
    ],
  };
  return map[dayKey] || [];
}
