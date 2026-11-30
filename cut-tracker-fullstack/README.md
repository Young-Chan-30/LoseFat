# 94 → 84 kg 保力量减脂全栈工作台（React + Tailwind + Supabase + SheetJS）

一套完全免费可部署的个人全栈减脂记录应用：
- **按真实日期永久云端存储**（不再每周覆盖丢失）
- **自动绘制每日晨重 + 7 天移动平均趋势图**（内置 89 kg 一阶段线与 84 kg 终极目标线）
- **内置你确认的最终食谱**（整颗馒头 + 4 全蛋 + 1 盒普通纯奶 + 食堂去皮大鸡腿饭 + 练前香蕉蛋白粉 + 晚餐 3 个去皮卤鸡腿与西兰花）及下拉等价替换
- **4 周循环保力量课表 + 每日 1 万步低冲击有氧补足换算**
- **一键导出全量历史多工作表 Excel（`.xlsx`）**

---

## 10 分钟免费部署步骤（Supabase + Vercel）

### 第 1 步：创建免费 Supabase 云端数据库
1. 打开 [https://supabase.com](https://supabase.com) 注册并点击 **New Project** 创建项目（免费版额度足够个人记录几十年）。
2. 进入左侧 **SQL Editor** → **New query**，将本项目的 `supabase/schema.sql` 全部复制粘贴进去，点击 **Run** 完成建表与行级安全策略（RLS）配置。
3. 进入左侧 **Project Settings** → **API**，复制以下两个值备用：
   - `Project URL`（对应 `VITE_SUPABASE_URL`）
   - `anon public` key（对应 `VITE_SUPABASE_ANON_KEY`）

### 第 2 步：本地运行测试（可选）
```bash
npm install
cp .env.example .env
# 将刚才复制的 URL 和 anon key 填入 .env
npm run dev
```

### 第 3 步：一键免费部署到 Vercel（手机电脑随时用）
1. 将本文件夹上传到你的 GitHub 私有或公开仓库。
2. 打开 [https://vercel.com](https://vercel.com) → **Add New Project** → 导入刚才的 GitHub 仓库。
3. 在 **Environment Variables** 中填入两个环境变量：
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. 点击 **Deploy**，约 1 分钟后即可获得专属 HTTPS 网址。
5. 在手机浏览器（iOS Safari / Android Chrome）打开该网址，点「分享 → 添加到主屏幕」，即可像原生 App 一样在健身房和食堂随手打卡！
