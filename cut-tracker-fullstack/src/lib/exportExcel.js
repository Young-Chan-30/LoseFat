import * as XLSX from 'xlsx';
import { getTodayStr } from './planData';

export function exportHistoryToExcel(dailyLogs = [], workoutSets = []) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: 历史饮食与晨重
  const dietRows = [...dailyLogs]
    .sort((a, b) => a.log_date.localeCompare(b.log_date))
    .map((r) => ({
      '日期': r.log_date,
      '日程类型': r.day_type === 'training' ? '高碳训练日' : r.day_type === 'rest' ? '周日全休' : '低碳恢复日',
      '减脂阶段': r.stage,
      '晨起体重(kg)': r.morning_weight_kg ?? '',
      '已吃热量(大卡)': r.total_kcal ?? 0,
      '蛋白质(g)': r.total_protein ?? 0,
      '碳水(g)': r.total_carbs ?? 0,
      '脂肪(g)': r.total_fat ?? 0,
      '鸡腿去皮': r.skin_off ? '是' : '否',
      '饮水达标': r.water_ok ? '是' : '否',
      '备注': r.notes || '',
    }));

  // Sheet 2: 历史力量训练明细
  const setRows = [...workoutSets]
    .sort((a, b) => a.log_date.localeCompare(b.log_date) || a.set_index - b.set_index)
    .map((s) => ({
      '日期': s.log_date,
      '训练周次': `第 ${s.week_num} 周`,
      '动作名称': s.exercise_name,
      '组号': `第 ${s.set_index + 1} 组`,
      '是否完成': s.done ? '已完成' : '未完成',
      '重量(kg)': s.weight_kg ?? '自重',
      '次数': s.reps,
      'RPE': s.rpe,
    }));

  // Sheet 3: 每日步数与有氧补足
  const stepRows = [...dailyLogs]
    .sort((a, b) => a.log_date.localeCompare(b.log_date))
    .map((r) => {
      const deficit = r.day_type === 'rest' ? 0 : Math.max(0, 10000 - (r.steps || 0));
      return {
        '日期': r.log_date,
        '日程类型': r.day_type === 'rest' ? '周日全休' : '目标 10,000 步',
        '已走步数': r.steps || 0,
        '步数缺口': deficit,
        '建议坡度快走(分钟)': deficit > 0 ? Math.ceil(deficit / 135) : 0,
        '达标状态': r.day_type === 'rest' ? '全休免打卡' : (r.steps || 0) >= 10000 ? '步数达标' : r.cardio_topup_done ? '有氧补足' : '未达标',
      };
    });

  const ws1 = XLSX.utils.json_to_sheet(dietRows.length ? dietRows : [{ '提示': '暂无历史记录' }]);
  const ws2 = XLSX.utils.json_to_sheet(setRows.length ? setRows : [{ '提示': '暂无训练明细' }]);
  const ws3 = XLSX.utils.json_to_sheet(stepRows.length ? stepRows : [{ '提示': '暂无步数记录' }]);

  XLSX.utils.book_append_sheet(wb, ws1, '历史饮食与晨重');
  XLSX.utils.book_append_sheet(wb, ws2, '力量训练明细');
  XLSX.utils.book_append_sheet(wb, ws3, '每日步数与有氧');

  XLSX.writeFile(wb, `减脂云端历史报表_${getTodayStr()}.xlsx`);
}
