# 初中生课外阅读管理工作台 · B 版第一阶段架构方案（修订版）

> 文档版本：v2.0（依据 PRD v2.0 与六项正式产品决定修订）  
> 日期：2026-12-02  
> 需求唯一依据：`初中生课外阅读管理工作台_PRD_v2.0_第一阶段原型开发.md`  
> 当前阶段：第一阶段 · 架构确认（本阶段不写业务代码，确认后进入第二阶段）

---

## 0. 依据、范围与六项正式决定

### 0.1 需求依据

已完整读取工作区根目录的 PRD 文件：`初中生课外阅读管理工作台_PRD_v2.0_第一阶段原型开发.md`（372 行）。
本方案逐条对照 PRD 的 P0/P1 范围、固定 Design System、数据模型、业务规则、示例数据与 16 条验收测试编写。PRD 未规定的视觉细节（如圆角、阴影、间距）只作为实现层默认值，不作为产品需求。

### 0.2 六项正式决定（已锁定，不再询问）

| # | 决定 | 落地方式 |
|---|---|---|
| 1 | PRD 为唯一需求依据 | 本方案与后续实现逐条对照 PRD；不自行臆造 PRD 未要求的页面/功能 |
| 2 | 严格使用固定色号 | 仅使用 PRD 第 4 节 HEX；主色 `#A8CDB8`、深薄荷 `#4F8069`、浅薄荷 `#DDEDE3`、背景 `#F5F7F2`、墨绿 `#293A32`；**禁用 `#2FB58C` 与旧色 `#29483B`** |
| 3 | 底部导航 4 个 Tab | 首页 / 书架 / 笔记 / 家长视图；购书状态是书架筛选条件；设置入口在首页右上角与家长视图 |
| 4 | 页数口径 | `pagesRead = endPage - startPage`；0→30 记 30，30→60 再记 30，累计 60，不重复累计 |
| 5 | 阅读记录管理 | 正常记录保存后不可直接编辑；删除需二次确认；页码倒退走独立更正流程，需原因，不计新增页数、不计日历；页码更正不计新增阅读页数与日历活动 |
| 6 | 示例身份 | 小满，初一；全部为虚构演示数据，不使用真实学生信息 |

### 0.3 本阶段范围

- 交付：技术选型、页面结构与导航、数据模型、Repository/存储设计、目录结构、Design System、示例数据、实施计划、测试计划、验收映射、风险与限制。
- 不做：业务代码、Supabase、真实账号、云同步、付费 API、AI 功能。
- 不把“计划实现”描述为“已完成”。

---

## 1. 技术选型及理由

| 领域 | 选型 | 理由 |
|---|---|---|
| 语言 | TypeScript 5.x | Book/ReadingSession/ReadingNote/ReadingGoal/AppSettings 与备份 schema 需要强类型约束 |
| UI 框架 | React 18 | 多页面 + 表单 + 弹层 + 列表状态，组件化清晰；生态成熟 |
| 构建 | Vite 7 | 启动快、静态产物简单、便于 390px 与局域网手机预览 |
| 路由 | react-router-dom（HashRouter） | 11 个页面/子页需要真实路由；Hash 模式可在任意静态服务器直接打开 |
| 样式 | 原生 CSS + CSS Variables + BEM | 逐字锁定 PRD 固定 HEX；不引入 UI 库覆盖品牌色；禁止渐变可被代码审查 |
| 状态 | React Context + useReducer + hooks | 原型规模无需 Redux/Zustand；页面不直接读写存储 |
| 持久化 | **IndexedDB**（`idb` 轻量封装） | PRD 明确“本地存储优先 IndexedDB”；异步、容量大于 localStorage；封装在 Repository 内 |
| 数据访问 | Repository 接口 + IndexedDB 实现 + InMemory 实现 | UI/业务/存储分离；第二阶段替换 Supabase 不改页面 |
| 图表 | 自绘 SVG / CSS 色块 | 不引图表库；颜色只取 PRD 色板；无渐变 |
| 图标 | 内联 SVG | 无外部图标依赖，离线稳定 |
| 日期 | 原生 Date + 自研本地日期工具 | 统一按设备本地时区生成 `YYYY-MM-DD`，避免 UTC 偏移 |
| 测试 | Vitest + React Testing Library + Playwright（系统 Chromium） | 领域规则单测 + 关键组件集成 + 真实链路 E2E + 390px/桌面截图 |
| 质量 | ESLint + `tsc --noEmit` | 提交前静态检查 |
| 后端 | 无 | 第一阶段不接 Supabase、不做云同步、不实现真实账号 |

### 1.1 关键取舍

1. **IndexedDB 而非 localStorage**：遵循 PRD 优先项；Repository 内部使用单个 `state` 对象仓库保存完整快照，保证写入原子性与备份一致性；接口仍按实体粒度设计，便于未来拆表迁移 Supabase。
2. **不引 UI 组件库**：避免默认主题引入 PRD 之外的品牌色。
3. **封面不依赖网络图片**：使用 PRD 色板内的纯色块 + Emoji/书名首字；**不使用渐变**。
4. **阅读记录不可原地编辑**：遵循决定 5；错误通过“二次确认删除后重录”或“更正页码流程”处理。
5. **统计不落库**：所有统计从同一数据层实时计算，避免写死与不一致。
6. **示例数据需用户主动加载**：首次进入显示空状态与“加载示例数据”入口，避免演示数据与真实数据无感知混用；加载后全局显示“演示数据”标识。

---

## 2. 信息架构与页面设计

### 2.1 一级导航（正式确定）

**手机底部 4 Tab：首页 / 书架 / 笔记 / 家长视图。**

- 购书状态不是 Tab，是书架中的筛选条件。
- 设置与数据入口：首页右上角齿轮；家长视图内也提供“设置与数据”入口。
- 阅读日历不是 Tab：从首页“日历摘要”卡片进入。
- 阅读计划为 P1：从首页/家长视图/书籍详情进入。

### 2.2 路由表

| ID | 页面 | 路由 | 优先级 | 入口 |
|---|---|---|---|---|
| P01 | 首页 | `/` | P0 | Tab 1 |
| P02 | 书架 | `/shelf` | P0 | Tab 2 |
| P03 | 添加/编辑书籍 | `/shelf/new`、`/shelf/:id/edit` | P0 | 书架/详情 |
| P04 | 书籍详情 | `/shelf/:id` | P0 | 书架/首页/家长 |
| P05 | 更新阅读进度 | `/shelf/:id/progress` | P0 | 首页继续阅读/详情 |
| P06 | 阅读日历 | `/calendar` | P0 | 首页日历摘要 |
| P07 | 笔记列表 | `/notes` | P0 | Tab 3 |
| P08 | 笔记编辑 | `/notes/new`、`/notes/:id/edit` | P0 | 笔记列表/书籍详情 |
| P09 | 家长视图 | `/parent` | P0 | Tab 4 |
| P10 | 阅读计划 | `/plan` | P1 | 首页/家长/详情 |
| P11 | 设置与数据 | `/settings` | P0 | 首页齿轮/家长视图 |

### 2.3 导航关系

```
底部 Tab：首页 ── 日历 / 设置 / 计划 / 书籍详情 / 更新进度
          书架 ── 添加 / 书籍详情 / 更新进度
          笔记 ── 笔记编辑
          家长视图 ── 设置与数据 / 计划 / 书籍详情

书籍详情 ── 更新进度 / 编辑 / 笔记编辑 / 计划
更新进度 ── 完成确认（达到总页数）
设置与数据 ── 导入预览 / 清空确认 / 示例数据确认
```

### 2.4 响应式规则

- **手机优先**：< 768px 单列；底部 4 Tab；顶部 AppBar；表单页/弹层使用底部抽屉或全屏页。
- **390px 重点验收**：左右 16px 安全边距；无横向溢出；触控 ≥ 44×44px；正文 ≥ 14px；底部导航 + 安全区；FAB/主按钮不被遮挡。
- **平板**：≥ 768px 双列书架。
- **桌面**：≥ 1024px 左侧 220px 侧边栏 + 内容最大 1120px + 书架 3–4 列；弹层居中 Modal。
- **键盘**：表单使用可滚动容器 + 底部固定保存栏，聚焦输入时 `scrollIntoView`，保存按钮不被键盘遮挡。

### 2.5 页面规格

#### P01 首页

**目标**：一屏看清阅读概览、继续阅读、最近记录、日历摘要与需要关注的书。

- 顶部：`小满，初一` + 今日日期 + 设置齿轮。
- 演示数据横幅（仅当存在 `isDemo` 数据）：`当前包含演示数据` + “清除演示数据/了解”。
- 概览统计（全部实时计算）：
  - 推荐书目数（书架书目总数）
  - 已购 / 未购
  - 已读完 / 在读 / 未开始
  - 累计阅读页数
  - 笔记数
- 继续阅读：`readingStatus = 正在阅读` 的书，按最近正常阅读日期倒序；显示封面、书名、当前/总页、进度条、最近阅读日期、`更新进度`按钮。
- 最近阅读：最近 5 条正常阅读记录（书名、日期、页数、时长/章节摘要）。
- 日历摘要：本月阅读天数、本月新增页数 + 最近 7 天活动条；点击进入 P06。
- 需要关注：最多 3 条，来自 P09 的关注规则；中性语气；点击进入对应书籍/家长视图。
- 空状态：无书籍时显示“还没有书” + `加载示例数据` / `添加第一本书`。
- 加载失败/存储不可用：显示错误说明与重试。

#### P02 书架

**目标**：完整管理书目，购书状态作为筛选条件。

- 搜索：书名 / 作者。
- 筛选：
  - 来源：全部 / 老师指定 / 老师推荐 / 教材配套 / 自主拓展 / 其他
  - 阅读要求：全部 / 必读 / 推荐 / 选读
  - 购书状态：全部 / 未购买 / 已购买 / 借阅 / 电子版
  - 阅读状态：全部 / 未开始 / 正在阅读 / 已读完 / 暂时搁置
- 排序：最近阅读 / 添加时间 / 进度 / 书名。
- 书籍卡片：纯色封面/占位图、书名、作者、来源徽标、阅读要求徽标、购书状态徽标、阅读状态徽标、当前页/总页数、进度条、最近阅读日期。
- 操作：点击进详情；卡片内 `更新进度`；顶部/悬浮 `添加书籍`。
- 结果计数；空状态；无搜索结果提示；清除筛选。
- 购书状态与阅读状态独立展示，均带文字，不只靠颜色。

#### P03 添加/编辑书籍

**字段**（按 PRD 6.3）：

- 书名（必填）
- 作者
- 封面（可选：色块 + Emoji/首字，色块仅取 PRD 色板）
- 出版社
- ISBN
- 总页数（正整数必填）
- 年级
- 学期
- 推荐来源（老师指定/老师推荐/教材配套/自主拓展/其他）
- 阅读要求（必读/推荐/选读）
- 推荐日期
- 计划完成日期
- 购书状态（未购买/已购买/借阅/电子版）
- 阅读状态（未开始/正在阅读/已读完/暂时搁置）
- 备注

**规则**：

- 新书默认 `currentPage = 0`、`readingStatus = 未开始`。
- 总页数改为小于当前页时：拒绝保存并提示“请先通过更正/删除记录将当前页降到总页数以内”，不静默截断。
- 选择“已读完”要求 `currentPage >= totalPages`，否则拒绝并提示。
- 选择“未开始”要求 `currentPage === 0` 且无正常阅读记录，否则拒绝。
- 删除书籍：二次确认，明确提示“将同时删除 N 条阅读记录、M 条笔记，且不可恢复”。
- 保存成功/失败均有明确提示。

#### P04 书籍详情

- Hero：封面、书名、作者、来源/要求/购书/阅读状态。
- 进度卡：当前页/总页数、完成率（最高 100%）、最近阅读日期、本书累计正常阅读页数、本书阅读天数、笔记数。
- 计划卡（P1）：计划完成日期、剩余页数、剩余天数、建议日均页数。
- 主操作：`更新进度`、`编辑`、`更多`（搁置/取消搁置、达到总页数时确认已读完、删除）。
- Tab：
  - 阅读历史：正常记录 + 更正记录；更正记录带“更正”标识与原因，并注明“不计入阅读页数与日历”；每条可删除（二次确认）。
  - 笔记：该书笔记列表 + 新增。
  - 基本信息：出版社、ISBN、年级/学期、推荐日期、计划完成日期、备注、创建/更新时间。
- 空状态：无记录/无笔记分别提示并给入口。

#### P05 更新阅读进度

**字段**：当前结束页码（必填）、阅读日期（默认今天，不得未来；允许补录过去日期）、阅读时长（选填）、章节（选填）、摘要（选填）。

**实时预览**：当前页 → 结束页、本次新增页数、更新后完成率与进度条。

**三种分支**：

| 输入 | 处理 |
|---|---|
| `endPage > currentPage` 且 `<= totalPages` | 正常阅读：生成独立 `ReadingSession(type=normal)`，`pagesRead = endPage - currentPage` |
| `endPage === currentPage` | 提示“页码未变化，不生成阅读记录”，禁用保存 |
| `endPage < currentPage` | 切换“更正页码”流程：必须填写更正原因；生成 `type=correction`、`pagesRead=0`；不计累计页数、不计日历、不计阅读天数、不计最近阅读日期 |
| `endPage > totalPages` | 阻止保存，提示总页数 |
| 书已读完 | 阻止新增正常记录，提示已读完；如需重读按已知限制处理 |

**完成确认**：达到总页数后弹出确认“是否确认已读完？”；确认后 `readingStatus=已读完`、写 `completedAt`；取消则保持“正在阅读”（100%），后续可再次确认。

**补录**：保留用户选择的过去日期，不得改成今天。

**防重复**：保存期间禁用按钮；Repository 再次校验；相同页码不生成活动。

#### P06 阅读日历

- 月份切换（上/下月；禁止进入未来月份）。
- 星期表头：周一 → 周日。
- 月网格：仅 `type=normal` 的正常记录产生活动；按当日新增页数显示 1–4 级强度（浅薄荷 → 深薄荷）；今天描边；未来日期置灰。
- 本月汇总：阅读天数（不同正常记录日期数）、新增页数。
- 点击日期：当天明细（书名、起止页、页数、时长、章节、摘要；同日同书多条逐条列出）。
- 图例；无活动月份空状态。
- **打开应用、浏览书架、编辑书籍、更正记录均不产生日历活动。**

#### P07 笔记列表

- 搜索：标题 / 原文摘录 / 个人理解 / 标签。
- 筛选：按书籍、按类型（8 类）。
- 笔记卡片：类型徽标、标题、关联书籍、章节/页码、摘录摘要、个人理解摘要、更新时间。
- 操作：查看/编辑/删除（二次确认）；新增笔记。
- 空状态 / 无搜索结果提示。
- 笔记必须关联书籍。

#### P08 笔记编辑

**字段**：关联书籍（必填）、类型（必填，8 类）、标题、章节、页码、原文摘录、个人理解/感悟（正文，必填）、标签。

**规则**：

- 摘录与个人理解分开存储。
- 页码若填写，必须在 `1..book.totalPages`。
- 保存后同时出现在笔记列表与对应书籍详情。
- 编辑/删除均有确认与反馈。

#### P09 家长视图

**统计**（全部实时计算）：

- 推荐书目总数
- 已购 / 未购（并展示未购买/已购买/借阅/电子版明细）
- 已读完 / 在读 / 未开始 / 搁置
- 累计阅读页数 / 本周阅读页数 / 本月阅读页数
- 笔记数
- 最近阅读日期

**关注规则（中性语气 + 文字/图标，不只靠颜色）**：

1. 老师指定但未购买：`source=老师指定` 且 `purchaseStatus=未购买`。
2. 已购长期未开始：`purchaseStatus != 未购买` 且 `readingStatus=未开始`，且距添加/推荐日期 ≥ `stagnationDays`（默认 14 天）。
3. 可能停滞：`readingStatus=正在阅读` 且距最近一条正常阅读记录 ≥ `stagnationDays`（默认 14 天）；未开始与暂时搁置排除。
4. 计划临近但进度落后：存在计划完成日期，剩余天数 0–7 天且当前页 < 总页数；显示建议日均页数。

**书目进度列表**：书名、阅读状态、进度、最近阅读日期；点击进详情。

**说明**：本阶段是本地原型，数据仅存当前浏览器/设备，不支持跨设备同步；角色只是视图切换，不是账号权限隔离。

#### P10 阅读计划（P1）

- 本周/本月目标：目标页数、已完成正常阅读页数、完成率、剩余页数。
- 新建/编辑目标：周期类型（周/月）、目标页数、起止日期、可选关联书籍。
- 单书计划：计划完成日期、剩余页数、剩余天数、建议日均页数（`ceil(剩余页数 / max(1, 剩余天数))`）。
- 计划是建议，不强制每天打卡；无目标时显示引导空状态。
- 若时间不足，至少提供入口与状态说明，不伪装为已完成。

#### P11 设置与数据

- 学生资料：姓名（小满）、年级（初一）、学期、停滞判定天数（默认 14）。
- 数据：
  - 导出 JSON（全量：schemaVersion、书籍、阅读记录、笔记、计划、设置）。
  - 导入 JSON：选择文件 → 校验 → 显示数据概要 → 覆盖二次确认 → 执行。
  - 加载示例数据：二次确认（会替换当前数据或提示先导出）。
  - 清除演示数据：仅删除 `isDemo=true` 的书籍/记录/笔记/计划。
  - 清空全部数据：二次确认。
- 存储说明：本地浏览器/设备；清理网站数据可能丢失；换设备需导出备份；本阶段不支持家庭跨设备同步。
- 显示当前 schemaVersion 与演示数据状态。

### 2.6 全局反馈与状态

- 加载中、加载失败（存储不可用/容量不足）、空状态、无搜索结果。
- 成功/失败 Toast，失败需含具体原因。
- 删除确认、覆盖导入确认、清空确认、加载示例数据确认。
- 表单字段级错误 + 顶部错误摘要。
- 所有按钮必须真实可操作，禁止装饰性假按钮。

---

## 3. 数据模型与业务规则

### 3.1 实体关系

```
Book 1 ──── N ReadingSession（含 normal / correction）
Book 1 ──── N ReadingNote
Book 1 ──── N ReadingGoal（可选关联单书）
AppSettings 1 ──── 全局设置
统计（Stats）不落库，全部由上述实体实时派生
```

### 3.2 枚举与中文标签

```ts
export type BookSource =
  | 'teacher_required'      // 老师指定
  | 'teacher_recommended'   // 老师推荐
  | 'textbook'              // 教材配套
  | 'self'                  // 自主拓展
  | 'other';                // 其他

export type ReadingRequirement =
  | 'required'    // 必读
  | 'recommended' // 推荐
  | 'optional';   // 选读

export type PurchaseStatus =
  | 'not_bought'  // 未购买
  | 'bought'      // 已购买
  | 'borrowed'    // 借阅
  | 'ebook';      // 电子版

export type ReadingStatus =
  | 'not_started' // 未开始
  | 'reading'     // 正在阅读
  | 'finished'    // 已读完
  | 'shelved';    // 暂时搁置

export type NoteType =
  | 'quote'       // 精彩摘抄
  | 'character'   // 人物分析
  | 'plot'        // 情节记录
  | 'theme'       // 主题思想
  | 'reflection'  // 阅读感悟
  | 'question'    // 疑难问题
  | 'exam'        // 考试重点
  | 'other';      // 其他

export type SessionType = 'normal' | 'correction';
export type GoalPeriod = 'week' | 'month';
```

### 3.3 TypeScript 模型

```ts
export interface Book {
  id: string;
  title: string;                 // 必填
  author: string;
  cover?: { emoji?: string; color?: string }; // 纯色，仅取 PRD 色板
  publisher?: string;
  isbn?: string;
  totalPages: number;            // 正整数，必填
  currentPage: number;           // 0..totalPages，由会话重算
  grade?: string;
  term?: string;
  source: BookSource;
  requirement: ReadingRequirement;
  recommendedAt?: string;        // YYYY-MM-DD
  plannedFinishAt?: string;      // YYYY-MM-DD
  purchaseStatus: PurchaseStatus;
  readingStatus: ReadingStatus;
  notes?: string;                // 书籍备注（PRD 的 notes 字段）
  completedAt?: string;          // 确认读完时间 ISO
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReadingSession {
  id: string;
  bookId: string;
  date: string;                  // 阅读日 YYYY-MM-DD（本地时区）
  startPage: number;             // 本次开始前当前页
  endPage: number;               // 本次结束页
  pagesRead: number;             // normal: endPage-startPage；correction: 0
  durationMinutes?: number;      // 0..1440
  chapter?: string;
  summary?: string;
  type: SessionType;
  correctionReason?: string;     // correction 必填
  isDemo?: boolean;
  createdAt: string;             // ISO
}

export interface ReadingNote {
  id: string;
  bookId: string;                // 必填
  type: NoteType;                // 必填
  title?: string;
  chapter?: string;
  page?: number;                 // 1..book.totalPages
  quote?: string;                // 原文摘录
  content: string;               // 个人理解/感悟，必填
  tags?: string[];
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReadingGoal {
  id: string;
  periodType: GoalPeriod;
  targetPages: number;
  startDate: string;             // YYYY-MM-DD
  endDate: string;               // YYYY-MM-DD
  bookId?: string;               // 可选单书计划
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  schemaVersion: number;         // 当前 1
  studentName: string;           // 小满
  grade: string;                 // 初一
  term?: string;
  stagnationDays: number;        // 默认 14
  demoDataLoaded: boolean;
  lastBackupAt?: string;
}

export interface AppData {
  schemaVersion: number;
  books: Book[];
  sessions: ReadingSession[];
  notes: ReadingNote[];
  goals: ReadingGoal[];
  settings: AppSettings;
}
```

### 3.4 进度与状态派生（以会话为事实来源）

每次新增/删除会话后，对该书执行 `recomputeBook(bookId)`：

```ts
// 1. 按 createdAt 升序重放会话（同时间保持数组插入顺序，避免随机 id 打乱）
let current = 0;
for (const s of sessionsOfBookSortedAsc) {
  current = s.endPage; // normal 与 correction 都以结束页作为新当前页
}
book.currentPage = clamp(current, 0, book.totalPages);

// 2. 状态派生
const hasNormal = sessionsOfBook.some(s => s.type === 'normal');
if (book.readingStatus === 'shelved') {
  // 用户主动搁置，保留
} else if (book.currentPage >= book.totalPages && book.completedAt) {
  book.readingStatus = 'finished';
} else if (book.currentPage > 0) {
  book.readingStatus = 'reading';
} else if (hasNormal) {
  // 边界：更正到 0 但存在正常历史，视为在读 0%，避免与“未开始”定义冲突
  book.readingStatus = 'reading';
} else {
  book.readingStatus = 'not_started';
}

// 3. 完成时间一致性
if (book.currentPage < book.totalPages) book.completedAt = undefined;
```

> `currentPage` 是派生缓存，但由统一 `recomputeBook` 维护；页面不得直接改写。删除/导入后必须全量重算。

### 3.5 正常阅读规则

| 场景 | 判定 | 处理 |
|---|---|---|
| 正常前进 | `currentPage < endPage <= totalPages` | 创建 `type=normal`，`pagesRead = endPage - currentPage` |
| 页码未变化 | `endPage === currentPage` | 拒绝，提示“页码未变化，不生成阅读记录” |
| 页码倒退 | `endPage < currentPage` | 拒绝普通保存，引导进入“更正页码”流程 |
| 超过总页数 | `endPage > totalPages` | 拒绝，提示总页数 |
| 非正整数 | 非整数 / ≤ 0 | 拒绝 |
| 未来日期 | `date > today` | 拒绝 |
| 时长非法 | `< 0` 或 `> 1440` | 拒绝 |
| 书已读完 | `readingStatus=finished` 且 `currentPage >= totalPages` | 拒绝新增正常记录 |
| 补录过去日期 | `date < today` | 允许，保留实际日期，不改今天 |
| 同日同书多次 | 同日已有记录 | 允许，生成多条独立记录；日历按天汇总并可看明细 |

### 3.6 更正页码规则（决定 5）

- 触发：`endPage < currentPage`，或用户主动选择“更正页码”。
- 必填：更正原因（非空）。
- 生成 `ReadingSession(type=correction, pagesRead=0, startPage=currentPage, endPage=更正后页码)`。
- **不计**累计阅读页数、阅读天数、最近阅读日期、日历活动、本周/本月页数。
- 允许将 `currentPage` 下调；若下调到总页数以下，清除 `completedAt` 并把状态恢复为“正在阅读”。
- 更正记录在阅读历史中显示“更正”徽标与原因，并注明不计统计。
- 不允许用更正流程增加页码（向上修正按正常阅读处理，计入新增页数）。
- 更正不生成日历活动。

### 3.7 删除规则

- **阅读记录删除**：二次确认，提示“删除后进度将按剩余记录重算，且不可恢复”；删除后 `recomputeBook`。
- **书籍删除**：二次确认，明确“同时删除 N 条阅读记录与 M 条笔记”；级联删除并重算全局统计。
- **笔记删除**：二次确认。
- **清空数据/导入覆盖**：二次确认。
- 所有删除按钮必须有明确确认文案，禁止无确认直接删除。

### 3.8 统计口径

| 指标 | 计算方式 |
|---|---|
| 完成率 | `min(100, currentPage / totalPages * 100)` |
| 累计阅读页数 | `sum(sessions.filter(type=normal).pagesRead)` |
| 阅读天数 | 正常记录的不同 `date` 数 |
| 最近阅读日期 | 正常记录中最大的 `date` |
| 本周阅读页数 | 本周一至周日正常记录 `pagesRead` 之和 |
| 本月阅读页数 | 当前自然月正常记录 `pagesRead` 之和 |
| 书目总数 | `books.length` |
| 已购 / 未购 | 已购 = `purchaseStatus != not_bought`；未购 = `not_bought`；另展示四种明细 |
| 已读完 / 在读 / 未开始 / 搁置 | 按 `readingStatus` 互斥计数 |
| 笔记数 | `notes.length` |
| 分类占比 | 按 `book.source` 或 `book.category`（本阶段用来源）汇总正常页数；如实现分类字段则用分类 |
| 单书累计页数 | 该书正常记录 `pagesRead` 之和 |
| 单书阅读天数 | 该书正常记录不同日期数 |

### 3.9 停滞与关注规则

- `stagnationDays` 默认 14，可在设置中调整。
- 可能停滞：`readingStatus=reading` 且 `today - max(normal.date) >= stagnationDays`。
- 未开始与暂时搁置不进入停滞提醒。
- 老师指定未购买：`source=teacher_required && purchaseStatus=not_bought`。
- 已购长期未开始：`purchaseStatus != not_bought && readingStatus=not_started && today - (recommendedAt ?? createdAt) >= stagnationDays`。
- 计划临近但落后：`plannedFinishAt` 存在，`0 <= 剩余天数 <= 7`，`currentPage < totalPages`；建议日均页数 = `ceil((totalPages-currentPage)/max(1, 剩余天数))`。
- 全部使用中性文案（如“这本书最近 15 天没有新的阅读记录，可以关注一下”），并配文字/图标，不只靠颜色。

### 3.10 备份数据模型

```json
{
  "app": "reading-workbench",
  "schemaVersion": 1,
  "exportedAt": "2026-12-02T07:44:00.000Z",
  "data": {
    "schemaVersion": 1,
    "books": [],
    "sessions": [],
    "notes": [],
    "goals": [],
    "settings": {
      "schemaVersion": 1,
      "studentName": "小满",
      "grade": "初一",
      "term": "上学期",
      "stagnationDays": 14,
      "demoDataLoaded": true
    }
  }
}
```

**导入校验**：

1. 合法 JSON 对象；`app` 匹配；`schemaVersion` 存在。
2. 版本低于当前 → 迁移；高于当前 → 拒绝并提示升级应用。
3. 五个集合类型正确；ID 唯一；引用完整性（`session.bookId`、`note.bookId`、`goal.bookId` 必须存在）。
4. 数值范围（总页数、当前页、页码、时长、目标页数）。
5. 全量校验通过后才写入；任一失败整体回滚，现有数据不变。
6. 导入后对所有书籍 `recomputeBook`，并重算统计。
7. 导入前显示概要：书籍数、记录数、笔记数、计划数、演示数据标记；覆盖需二次确认。

---

## 4. Repository 与存储设计

### 4.1 分层

```
pages/components  →  state (Context/hooks)  →  Repository 接口
                                                   ├── IndexedDbRepository（本阶段）
                                                   ├── InMemoryRepository（测试）
                                                   └── SupabaseRepository（预留空实现）
```

页面与组件**不得**直接访问 IndexedDB/localStorage；所有读写经 Repository。

### 4.2 Repository 接口

```ts
export interface ReadingRepository {
  init(): Promise<void>;
  getSnapshot(): AppData;

  listBooks(): Promise<Book[]>;
  getBook(id: string): Promise<Book | null>;
  createBook(input: CreateBookInput): Promise<Book>;
  updateBook(id: string, patch: UpdateBookInput): Promise<Book>;
  deleteBook(id: string): Promise<void>;

  listSessions(filter?: { bookId?: string; date?: string }): Promise<ReadingSession[]>;
  addNormalSession(input: CreateNormalSessionInput): Promise<ReadingSession>;
  addCorrection(input: CreateCorrectionInput): Promise<ReadingSession>;
  deleteSession(id: string): Promise<void>;

  listNotes(filter?: { bookId?: string; type?: NoteType; query?: string }): Promise<ReadingNote[]>;
  createNote(input: CreateNoteInput): Promise<ReadingNote>;
  updateNote(id: string, patch: UpdateNoteInput): Promise<ReadingNote>;
  deleteNote(id: string): Promise<void>;

  listGoals(): Promise<ReadingGoal[]>;
  createGoal(input: CreateGoalInput): Promise<ReadingGoal>;
  updateGoal(id: string, patch: UpdateGoalInput): Promise<ReadingGoal>;
  deleteGoal(id: string): Promise<void>;

  getSettings(): Promise<AppSettings>;
  updateSettings(patch: Partial<AppSettings>): Promise<AppSettings>;

  exportBackup(): Promise<BackupEnvelope>;
  importBackup(payload: unknown): Promise<ImportResult>; // 覆盖导入
  loadDemoData(): Promise<void>;
  clearDemoData(): Promise<void>;
  clearAll(): Promise<void>;
  resetToEmpty(): Promise<void>;
}
```

### 4.3 IndexedDB 实现

- DB：`reading-workbench`，版本 1。
- Object store：`state`，key `app-data`，value 为完整 `AppData` 快照。
- 所有写操作：读取快照 → 领域层校验/变更 → 单事务写回 → 更新内存快照。
- 优点：原子、简单、备份一致；接口按实体粒度，未来 Supabase 可按表拆分。
- 错误处理：打开失败/配额不足/事务失败 → 抛出带用户可读文案的错误，由 UI 显示；不静默吞错。
- 测试：`InMemoryRepository` 实现同一接口，使用 `structuredClone` 隔离。

### 4.4 Supabase 预留

- `supabase-repository.ts` 仅保留类与接口签名，所有方法抛 `NotImplementedError`；不引入 SDK、不写 URL/密钥、不发网络请求。
- README 说明第二阶段替换点：`RepositoryProvider` 切换实现即可。

---

## 5. 项目目录结构

```
project/
├── docs/
│   ├── STAGE1-ARCHITECTURE.md
│   ├── STAGE2-REPORT.md
│   └── STAGE3-ACCEPTANCE.md
├── public/
│   └── sample-data.json
├── scripts/
│   └── generate-sample-data.ts
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── styles/
│   │   ├── tokens.css
│   │   ├── base.css
│   │   └── components.css
│   ├── domain/
│   │   ├── types.ts
│   │   ├── constants.ts          # 枚举、中文标签、状态配色
│   │   ├── date.ts               # 本地日期、周/月边界
│   │   ├── progress.ts           # recomputeBook、完成率
│   │   ├── validation.ts         # 书籍/正常记录/更正/笔记/目标校验
│   │   ├── stats.ts              # 首页/家长/计划统计
│   │   ├── calendar.ts           # 月网格、按日汇总
│   │   ├── attention.ts          # 停滞/未购/计划落后
│   │   └── backup.ts             # schema、校验、迁移、导入预览
│   ├── data/
│   │   ├── repository.ts
│   │   ├── indexeddb-repository.ts
│   │   ├── in-memory-repository.ts
│   │   ├── supabase-repository.ts
│   │   ├── demo-data.ts          # buildDemoData(today)
│   │   └── id.ts
│   ├── state/
│   │   ├── RepositoryProvider.tsx
│   │   ├── AppProvider.tsx
│   │   └── useAppData.ts
│   ├── components/
│   │   ├── layout/               # AppShell / BottomNav / Sidebar / AppBar / PageHeader
│   │   ├── ui/                   # Button / Card / Chip / Badge / Sheet / Modal / Toast / ProgressBar / EmptyState / ConfirmDialog / Field
│   │   ├── book/                 # BookCard / BookCover / BookForm / ProgressSummary
│   │   ├── reading/              # ProgressForm / SessionList / CorrectionForm / CompletionDialog
│   │   ├── calendar/             # MonthGrid / DayDetail
│   │   ├── note/                 # NoteCard / NoteForm
│   │   ├── stats/                # StatGrid / MiniBarChart / AttentionList / BookProgressList
│   │   └── data/                 # ExportButton / ImportDialog / DataSafetyNote
│   ├── pages/
│   │   ├── HomePage.tsx          # P01
│   │   ├── ShelfPage.tsx         # P02
│   │   ├── BookFormPage.tsx      # P03
│   │   ├── BookDetailPage.tsx    # P04
│   │   ├── ProgressPage.tsx      # P05
│   │   ├── CalendarPage.tsx      # P06
│   │   ├── NotesPage.tsx         # P07
│   │   ├── NoteFormPage.tsx      # P08
│   │   ├── ParentPage.tsx        # P09
│   │   ├── PlanPage.tsx          # P10
│   │   └── SettingsPage.tsx      # P11
│   └── test/
│       ├── setup.ts
│       └── fixtures.ts
├── tests/e2e/
│   ├── acceptance.spec.ts
│   ├── persistence.spec.ts
│   ├── backup.spec.ts
│   ├── responsive.spec.ts
│   └── screenshots.spec.ts
├── screenshots/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── playwright.config.ts
├── .eslintrc.cjs
├── README.md
├── TEST-REPORT.md
└── KNOWN-ISSUES.md
```

### 5.1 分层职责

| 层 | 职责 | 禁止 |
|---|---|---|
| `domain/` | 纯函数：校验、派生、统计、日历、关注、备份 | 不访问 DOM/IndexedDB/React |
| `data/` | Repository 实现、事务、快照、演示数据 | 不写 UI 文案、不依赖 React |
| `state/` | 加载、调用 Repository、Toast、全局刷新 | 不直接读写 IndexedDB |
| `components/` | 展示与交互 | 不写业务规则 |
| `pages/` | 组合页面、路由参数、编排 | 不绕过 Repository 改数据 |

---

## 6. 固定 Design System（逐字执行）

### 6.1 色彩 Token（仅允许以下 HEX）

```css
:root {
  --bg:            #F5F7F2; /* 页面背景 */
  --mint-primary:  #A8CDB8; /* 主品牌薄荷绿、欢迎区、主视觉块 */
  --mint-light:    #DDEDE3; /* 浅色统计卡、标签底、柔和分区 */
  --mint-deep:     #4F8069; /* 主按钮、进度条、选中导航、主要图标 */
  --ink:           #293A32; /* 主标题、正文、重要数字 */
  --sage:          #78867C; /* 辅助说明、次级文字 */
  --surface:       #FFFFFF; /* 卡片、表单、弹窗 */
  --border:        #DCE5DC; /* 卡片边框、分割线、输入框边框 */
  --champagne:     #C5AA78; /* 少量装饰、非关键标签强调 */
  --success:       #3F795B; /* 成功/已完成，配白字 */
  --warning:       #A66B2D; /* 待处理/即将到期，配白字 */
  --danger:        #B64B4B; /* 错误/删除/校验失败，配白字 */
  --info:          #477A91; /* 信息提示，配白字 */
  --disabled-bg:   #E8ECE8;
  --disabled-text: #929B93;
}
```

**禁止**：`#2FB58C`、旧森林深绿 `#29483B`、任何 PRD 之外的品牌色、荧光绿、高饱和绿、渐变、大面积金色。

### 6.2 使用规则

- 页面大面积 `#F5F7F2`；卡片/表单/弹窗 `#FFFFFF`。
- 主按钮统一 `#4F8069` 背景 + 白色文字；hover/pressed 用 `filter: brightness(0.94)`，不改变色相、不新增品牌色。
- `#A8CDB8` 用于品牌区/欢迎区；不直接承载小号白字，文字用 `#293A32`。
- `#DDEDE3` 用于轻量背景；正文用 `#293A32` 或 `#4F8069`。
- `#C5AA78` 仅少量点缀，不做大面积背景或主按钮。
- 状态色必须同时配文字或图标，不能仅靠颜色表达。
- 不使用渐变；封面/图表/进度均用纯色。
- 字体：正文系统中文无衬线；标题可用有书卷气的系统衬线回退，但正文必须清晰。
- 小字号不得使用浅灰文字压在白底上；注意对比度。

### 6.3 组件状态

| 组件 | 规范 |
|---|---|
| Primary Button | `#4F8069` 底 + 白字；最小高 44px；禁用 `#E8ECE8` + `#929B93` |
| Secondary Button | 白底 + `#DCE5DC` 边框 + `#293A32` 文字 |
| Danger Button | `#B64B4B` 底 + 白字 |
| Selected Tab | `#DDEDE3` 底 + `#4F8069` 文字/图标 |
| Progress Bar | 轨道 `#DDEDE3`，进度 `#4F8069`，圆角 |
| Status Badge | 对应状态色 + 文字/图标；浅色底可用 `#DDEDE3` |
| Input | 白底 + `#DCE5DC` 边框；聚焦 `#4F8069` 2px 外框；错误 `#B64B4B` |
| Card | 白底 + `#DCE5DC` 1px 边框 + 轻阴影（实现层默认） |
| Disabled | `#E8ECE8` 底 + `#929B93` 文字 |

### 6.4 实现层默认值（PRD 未规定，不视为产品要求）

- 间距 4 的倍数：4/8/12/16/20/24/32。
- 圆角：10/14/18/24，pill 999。
- 阴影：`0 6px 20px rgba(41, 58, 50, 0.06)`；不使用彩色阴影。
- 字体层级：display 28/36、h1 22/30、h2 18/26、h3 16/24、body 15/24、small 13/20、caption 12/16。
- 底部导航高 60px + `env(safe-area-inset-bottom)`。
- 桌面侧边栏 220px；内容最大 1120px。

### 6.5 封面规范

- 纯色底（仅 `#A8CDB8` / `#DDEDE3` / `#4F8069` / `#C5AA78`）+ Emoji 或书名首字。
- `#4F8069` 底用白字/白图标；其余用 `#293A32`。
- 不使用渐变、不使用网络图片作为默认封面。

---

## 7. 示例数据（严格按 PRD 第 9 节）

### 7.1 学生与设置

- 姓名：小满；年级：初一；学期：上学期。
- `stagnationDays = 14`；`demoDataLoaded = true`。
- 所有示例实体 `isDemo = true`，并在全局显示“演示数据”横幅。

### 7.2 书籍（PRD 指定 6 本 + 2 本补充覆盖筛选）

| 书名 | 作者 | 总页数 | 当前页 | 来源 | 要求 | 购书状态 | 阅读状态 | 说明 |
|---|---|---|---|---|---|---|---|---|
| 西游记 | 吴承恩 | 800 | 320 | 老师指定 | 必读 | 已购买 | 正在阅读 | PRD 指定 |
| 朝花夕拾 | 鲁迅 | 160 | 160 | 教材配套 | 必读 | 已购买 | 已读完 | PRD 指定；`completedAt` |
| 骆驼祥子 | 老舍 | 280 | 70 | 老师推荐 | 推荐 | 已购买 | 正在阅读 | PRD 指定 |
| 水浒传 | 施耐庵 | 900 | 0 | 老师指定 | 必读 | 未购买 | 未开始 | PRD 指定；关注项 |
| 海底两万里 | 儒勒·凡尔纳 | 300 | 0 | 自主拓展 | 选读 | 已购买 | 未开始 | PRD 指定；长期未开始 |
| 昆虫记 | 让-亨利·法布尔 | 260 | 120 | 老师推荐 | 推荐 | 已购买 | 正在阅读 | PRD 指定；最近记录 15 天前，触发停滞 |
| 苏东坡传 | 林语堂 | 352 | 40 | 自主拓展 | 选读 | 电子版 | 暂时搁置 | 补充覆盖“搁置/电子版” |
| 红星照耀中国 | 埃德加·斯诺 | 384 | 0 | 老师推荐 | 推荐 | 借阅 | 未开始 | 补充覆盖“借阅” |

> 页数为演示数据，允许修改；不包含任何真实学生信息。

### 7.3 阅读记录（≥ 10 条，跨日期，含同日同书多条与 14 天前记录）

- 西游记：`0→80`（-20 天）、`80→150`（-12 天）、`150→220`（-14 天，满足“14 天前记录”）、`220→270`（-1 天）、`270→320`（-1 天，同日同书第二条）→ 累计 320。
- 朝花夕拾：`0→60`（-25 天）、`60→110`（-18 天）、`110→160`（-10 天）→ 累计 160，已读完。
- 骆驼祥子：`0→30`（-8 天）、`30→70`（-3 天）→ 累计 70。
- 昆虫记：`0→50`（-30 天）、`50→90`（-22 天）、`90→120`（-15 天）→ 累计 120；最后记录 15 天前，触发停滞。
- 苏东坡传：`0→40`（-40 天）→ 累计 40，搁置。
- 每条含 `durationMinutes`、`chapter`、`summary`（部分可选字段留空以测试空值）。
- 同日同书多条：西游记 -1 天两条；日历按天汇总，点击可看两条明细。

### 7.4 笔记（8 条，覆盖全部 8 类）

| 类型 | 关联书籍 | 标题示例 |
|---|---|---|
| 精彩摘抄 | 朝花夕拾 | 藤野先生的背影 |
| 人物分析 | 西游记 | 孙悟空的成长 |
| 情节记录 | 骆驼祥子 | 三次买车 |
| 主题思想 | 朝花夕拾 | 温情的回忆 |
| 阅读感悟 | 昆虫记 | 观察的力量 |
| 疑难问题 | 西游记 | 紧箍咒的象征 |
| 考试重点 | 骆驼祥子 | 祥子悲剧原因 |
| 其他 | 苏东坡传 | 苏轼的黄州岁月 |

每条含 `quote`、`content`、`chapter`、`page`、`tags`；摘录与个人理解分开。

### 7.5 阅读计划（P1）

- 本周目标：`targetPages = 120`，起止为本周一至周日。
- 本月目标：`targetPages = 400`，起止为本月 1 日至月末。
- 单书计划：西游记 `plannedFinishAt = 今天 + 30 天`；骆驼祥子 `今天 + 14 天`（用于“计划临近”演示）。

### 7.6 示例数据生成方式

- `src/data/demo-data.ts` 提供 `buildDemoData(today: Date): AppData`，日期相对今天生成，保证任何时间加载日历都有内容。
- `scripts/generate-sample-data.ts` 调用同一函数，输出 `public/sample-data.json`，供“导入 JSON”验收。
- 首次进入不自动写入示例数据；显示空状态与 `加载示例数据` 按钮。加载后全局横幅标识演示数据；设置页可“清除演示数据”。

---

## 8. 实施计划（第二阶段）

### 8.1 里程碑

| 里程碑 | 内容 | 完成判定 |
|---|---|---|
| M0 工程与设计系统 | Vite + React + TS；tokens/base/components；AppShell + 4 Tab；390px/桌面骨架 | 无横向溢出；色板仅 PRD HEX；无渐变 |
| M1 领域层 | types/date/progress/validation/stats/calendar/attention/backup | 单测覆盖正常/倒退/超页/同页/未来/补录/更正/删除重算 |
| M2 Repository | 接口 + IndexedDB + InMemory + Supabase 空实现；演示数据 | CRUD 落库；刷新保留；错误可读 |
| M3 首页 P01 | 概览、继续阅读、最近记录、日历摘要、关注、空状态 | 统计与数据一致；按钮可用 |
| M4 书架 P02 + 书籍表单 P03 | 搜索、4 组筛选、排序、卡片、增删改、购书状态 | 筛选/排序正确；删除级联确认；总页数校验 |
| M5 详情 P04 + 进度 P05 | 进度卡、历史、完成确认、正常/同页/倒退/超页分支 | 20+30+25=75 场景通过；更正不计统计/日历 |
| M6 日历 P06 | 月网格、强度、月度汇总、日明细 | 仅正常记录；打开应用不打卡；同日多条可看 |
| M7 笔记 P07/P08 | 8 类、搜索筛选、CRUD、书籍关联 | 列表与详情均可见；页码校验 |
| M8 家长 P09 | 统计、关注规则、进度列表、本地说明 | 14 天停滞正确；未开始/搁置排除；语气中性 |
| M9 计划 P10 + 设置数据 P11 | 周/月目标、单书计划、导出/导入/示例/清空 | 导入预览+二次确认；导出可恢复；清空确认 |
| M10 响应式与可用性 | 390px 精修、桌面、键盘、焦点、触控、空/错状态 | 390×844 截图；主要操作 ≥44px |
| M11 测试与交付 | Vitest/RTL/Playwright、截图、TEST-REPORT、KNOWN-ISSUES、README | 16 条验收逐项有结果 |

### 8.2 测试计划

| 层级 | 工具 | 覆盖 |
|---|---|---|
| 单元 | Vitest | 进度重算、正常/更正校验、同页/倒退/超页/未来/补录、统计、日历、停滞、计划建议、备份校验/迁移 |
| 集成 | RTL | 进度表单三分支、书架筛选排序、笔记 CRUD、导入预览、删除确认 |
| E2E | Playwright | 16 条验收测试；刷新持久化；导出→清空→导入；390px 无横向溢出；同日多条；14 天停滞 |
| 视觉 | Playwright | 390×844 与 1440×900 全页面截图 |
| 手工 | 验收清单 | 逐项对照 PRD 第 13 节 |

### 8.3 PRD 16 条验收测试 → 实现点

| # | 验收 | 实现/验证 |
|---|---|---|
| 1 | 添加书籍并显示在书架 | P03 保存 → Repository → P02 列表 |
| 2 | 当前页 0→20，新增 20，进度正确 | P05 normal；`pagesRead=20` |
| 3 | 再 20→50，新增 30，累计 50，保留两条历史 | 两条独立 session；累计 50 |
| 4 | 再 50→75，新增 25，累计 75 | 第三条 session；累计 75 |
| 5 | 页码倒退不得作为普通阅读保存 | `endPage<current` 拒绝，转更正流程 |
| 6 | 超过总页数阻止保存 | `endPage>totalPages` 拒绝 |
| 7 | 相同页码不生成阅读活动 | `endPage===current` 拒绝 |
| 8 | 日历只显示有效记录，打开应用不打卡 | 日历只读 normal；无自动写入 |
| 9 | 同日多条记录可查看明细 | 日历按天汇总 + 日详情逐条 |
| 10 | 笔记在笔记列表和书籍详情均可找到 | 同一 notes 数据源 |
| 11 | 14 天未更新且非搁置显示停滞 | attention.ts 规则 |
| 12 | 刷新后数据保留 | IndexedDB 持久化 |
| 13 | JSON 导出、清空、导入后恢复且统计一致 | backup + 导入后 recompute |
| 14 | 示例数据有明显标记 | 全局演示横幅 + `isDemo` |
| 15 | 390px 无横向溢出、主要操作可触控 | Playwright 视口 + 触控尺寸 |
| 16 | 所有按钮真实可操作 | E2E 覆盖主流程；无装饰按钮 |

---

## 9. 异常与边界处理

| 场景 | 处理 |
|---|---|
| 书名为空 | 表单校验，阻止保存 |
| 总页数非正整数 | 阻止保存 |
| 页码超限 | 阻止，提示总页数 |
| 页码倒退 | 普通保存拒绝，引导更正流程 |
| 页码未变化 | 提示不生成记录，禁用保存 |
| 同日多次阅读 | 允许多条；日历汇总+明细 |
| 过去日期补录 | 保留实际日期 |
| 删除有记录的书 | 二次确认，说明级联删除记录/笔记 |
| 修改总页数导致当前页超限 | 拒绝保存，要求先更正/删除 |
| 已读完再次阅读 | 阻止新增；提供明确说明（见已知限制） |
| 导入格式错误/重复 ID/版本不兼容 | 全量校验失败则整体回滚；版本高拒绝 |
| 存储不可用/容量不足 | 捕获异常，显示可读错误 + 建议导出备份 |
| 无搜索结果 | 明确提示 + 清除筛选 |
| 误清空数据 | 二次确认；建议先导出 |
| 示例数据与真实数据混用 | 全局演示标识；支持仅清除演示数据 |
| 日期时区偏差 | 统一本地 `YYYY-MM-DD`，不做 UTC 转换 |

---

## 10. 交付物（第三阶段）

1. 可运行完整源代码与目录。
2. README：依赖、启动命令、局域网手机预览步骤、数据存储说明。
3. 示例 JSON（`public/sample-data.json`）。
4. 桌面与 390px 手机截图。
5. 测试报告（通过/失败/未实现）。
6. 已知问题与技术限制。
7. 明确说明：本地数据，不是云端共享数据；跨设备同步第二阶段实现。

---

## 11. 已知技术限制（设计阶段预判）

1. 单浏览器/单设备本地数据；清理站点数据会丢失；无跨设备同步（本阶段明确不做）。
2. 自填页码是自我记录，不代表已验证阅读真实性（PRD 产品原则）。
3. 已读完书籍不支持“重读计数”；如需重读，本阶段只能调整总页数/新建书籍（将在 KNOWN-ISSUES 说明）。
4. 更正记录会下调当前页但不回滚累计阅读页数（遵循 PRD “更正不计”的口径），因此极端情况下累计页数可能高于当前进度对应页数；将在界面说明。
5. 封面为纯色 + Emoji/首字，不提供真实书封图片。
6. 无 AI、OCR、扫码、排行榜、社交分享、学校端。
7. 日期按设备本地时区；跨时区旅行可能影响“今天”的判定。
8. 角色仅为视图切换，不是真实账号权限隔离。

---

## 12. 实现层默认选择（无需再次确认，若有异议请在确认时指出）

1. 学生姓名/年级默认“小满 / 初一”，可在设置修改。
2. 停滞天数默认 14，可配置。
3. “已购”统计口径 = 已购买 + 借阅 + 电子版；同时展示四种明细。
4. “已购长期未开始”阈值沿用 `stagnationDays`（默认 14 天）。
5. “计划临近”定义为计划完成日前 7 天内且未读完。
6. 导入采用“覆盖”模式（PRD 只要求覆盖二次确认）；不做合并导入。
7. 封面纯色仅取 PRD 四色（主薄荷/浅薄荷/深薄荷/香槟），不用渐变。
8. 示例数据由用户主动加载，首次进入显示空状态。

---

**阶段状态：架构方案已按 PRD v2.0 与六项正式决定修订完成，等待确认。确认后进入第二阶段开发，不提前实现。**
