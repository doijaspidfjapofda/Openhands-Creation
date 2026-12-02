# 初中生课外阅读管理工作台 · B 版第一阶段

面向初一学生与家长的手机优先课外阅读管理原型。当前为**第一阶段：纯前端 + 单浏览器本地持久化**，不连接 Supabase，不实现账号、家庭共享或跨设备云同步。

- PRD 依据：`初中生课外阅读管理工作台_PRD_v2.0_第一阶段原型开发.md`
- 独立实现：未引用 WorkBuddy 代码或运行结果
- 技术栈：React 18 + TypeScript + Vite + React Router + IndexedDB（`idb`）
- 测试：Vitest 73 项 + Playwright 14 项，全部通过
- 生产构建：`npm run build` 通过

> 数据只保存在当前浏览器的 IndexedDB 中。清除浏览器站点数据、换浏览器或换设备都不会自动带走数据。请先在「设置与数据」导出 JSON 备份。家长视图只是界面视图，不是真实账号权限隔离。

---

## 1. 已实现范围

| 模块 | 实现内容 |
| --- | --- |
| 首页 | 本月阅读概览、书目/购书/阅读状态统计、继续阅读、最近阅读、7 天阅读摘要、需要关注 |
| 书架 | 8 本示例书、搜索、来源/阅读要求/购书状态/阅读状态筛选、排序、购书状态筛选 |
| 老师推荐书单 | 来源徽标、阅读要求徽标、推荐日期、老师指定/老师推荐筛选 |
| 添加/编辑书籍 | 书名、作者、总页数、出版社、ISBN、年级学期、来源、要求、推荐日期、计划完成日期、购书状态、阅读状态、封面、备注 |
| 书籍详情 | 基本信息、进度、计划、阅读历史、读书笔记、更新进度、搁置、确认读完、删除 |
| 阅读进度 | 当前结束页码、阅读日期、时长、章节、摘要、本次新增页数与完成率预览 |
| 阅读历史 | 每次正常阅读独立成条；同一天同一本书可多条；更正记录单独标识 |
| 阅读日历 | 只有正常阅读记录产生活动；按天汇总、1–4 级强度、点击查看明细；打开应用不打卡 |
| 读书笔记 | 8 种类型、新增、编辑、删除、按书籍/类型筛选、搜索标题/摘录/感悟/标签 |
| 家长视图 | 书目总数、已购/未购/借阅/电子版、已读完/在读/未开始/搁置、累计/本周/本月页数、笔记数、最近阅读、停滞关注 |
| 阅读计划 | 周/月目标、单书计划完成日期、剩余页数、剩余天数、建议日均页数 |
| 设置与数据 | 学生资料、停滞判定天数、JSON 完整导出、导入预览与覆盖恢复、示例数据加载/清除、清空全部数据二次确认、存储说明 |
| 响应式 | 375/390/430 手机、768 平板、1024/1366 桌面共用同一套代码；手机底部 4 Tab，平板底部 Tab 居中，桌面侧边栏 |

底部导航固定 4 个 Tab：**首页、书架、笔记、家长视图**。购书状态是书架里的筛选条件，不是独立 Tab。设置入口在首页/家长视图右上角齿轮，以及桌面侧边栏。

---

## 2. 技术选型

| 层 | 选型 | 说明 |
| --- | --- | --- |
| UI | React 18 + TypeScript | 组件化、严格类型 |
| 构建 | Vite 6 | 快速开发与静态构建 |
| 路由 | React Router 6（HashRouter） | 静态托管无需服务端 rewrite |
| 持久化 | IndexedDB + `idb` | 容量与结构化数据优于 localStorage |
| 领域层 | 纯 TypeScript | 不依赖 React/DOM，便于单测与未来复用 |
| 数据访问 | Repository 接口 + 抽象基类 | UI 不直接读写 IndexedDB |
| 单元/组件测试 | Vitest + Testing Library + jsdom | 领域、仓储、表单组件 |
| 端到端测试 | Playwright + Chromium | 375/390/430/768/1024/1366 视口真实操作与布局断言 |
| 示例数据 | TypeScript 脚本 + JSON | 可重新生成，明确 `isDemo` 标记 |

没有引入 UI 组件库、图表库或状态管理库。样式使用 PRD 固定色板的手写 CSS，避免额外品牌色和渐变。

---

## 3. 项目结构

```text
.
├── src/
│   ├── domain/                 # 纯业务规则：类型、校验、进度、统计、日历、关注、备份
│   ├── data/                   # Repository 接口、基类、IndexedDB、内存实现、Supabase 占位
│   ├── state/                  # RepositoryProvider、AppProvider、useApp
│   ├── components/             # layout / ui / book / reading / note / calendar / stats / data
│   ├── pages/                  # 首页、书架、详情、进度、日历、笔记、家长、计划、设置
│   ├── styles/                 # tokens.css / base.css / components.css
│   └── test/                   # Vitest setup 与测试夹具
├── tests/e2e/app.spec.ts       # Playwright 基础验收测试
├── tests/e2e/regression.spec.ts # 第二阶段完整回归测试
├── scripts/generate-sample-data.ts
├── public/sample-data.json     # 可导入的示例 JSON
├── docs/                       # 架构、测试报告、阶段汇报
├── screenshots/                # 手机、平板、桌面与响应式对照截图
├── README.md
├── package.json
└── playwright.config.ts
```

---

## 4. 快速开始

### 4.1 环境

- Node.js 20+（本机实测 Node 24.22.2）
- npm 10+
- 现代浏览器（Chrome / Edge / Safari / Firefox，需支持 IndexedDB）
- E2E 需要 Chromium：优先使用系统 `/usr/bin/chromium`；没有时运行 `npx playwright install chromium`

### 4.2 安装与启动

```bash
cd reading-workbench
npm install
# 或使用锁文件可复现安装：npm ci
npm run dev
```

打开：

- 本机电脑：<http://localhost:12000/>
- 本工作区预览：<https://work-1-pslbdnbeiiljbkxe.prod-runtime.all-hands.dev/>（对应端口 12000）
- 局域网手机：`http://<电脑局域网IP>:12000/`（手机与电脑在同一 Wi-Fi）

### 4.3 生产构建与预览

```bash
npm run build
npm run preview
```

`npm run build` 会先执行 `tsc --noEmit`，再输出到 `dist/`。`npm run preview` 默认监听 12000 端口；如果 `npm run dev` 还占用该端口，先停止 dev 再预览。

### 4.4 在电脑浏览器查看手机布局

不需要安装手机 App，也不需要单独打开手机项目。应用根据浏览器 CSS 视口宽度自动切换布局；同一套代码、路由、状态和 IndexedDB 数据在三种设备布局间共用。

Chrome / Edge：

1. 打开 <https://work-1-pslbdnbeiiljbkxe.prod-runtime.all-hands.dev/>。
2. 按 `F12` 或 `Ctrl + Shift + I` 打开开发者工具。
3. 按 `Ctrl + Shift + M`，或点击工具栏的「Toggle device toolbar / 设备切换」图标。
4. 在设备下拉框选择 `iPhone 12 Pro`（390×844），或选择 `Responsive` 后手动填入宽度 390、高度 844。
5. 刷新页面。此时会看到手机布局：底部 4 Tab、单列书架、2 列统计卡片。

建议验收宽度：

| 设备 / 宽度 | 浏览器模拟方式 | 预期布局 |
| --- | --- | --- |
| 375×812 | iPhone SE / iPhone 12 mini | 单列书架、底部 4 Tab |
| 390×844 | iPhone 12 Pro / 13 / 14 | 重点验收宽度，底部 4 Tab |
| 430×932 | iPhone 14 Pro Max | 单列书架、底部 4 Tab |
| 768×1024 | iPad Mini 竖屏 / Responsive | 2 列书架、4 列统计、底部 Tab 居中 |
| 1024×768 | iPad Pro 横屏 / Responsive | 左侧导航、3 列书架、4 列统计 |
| 1366×900 | 桌面 / Responsive | 左侧导航、3 列书架、内容最大宽度 1120px |

也可以不使用设备模拟，直接把浏览器窗口拖窄：宽度 `<1024px` 出现底部 4 Tab，`<768px` 使用单列手机布局；宽度 `≥1024px` 恢复左侧导航桌面布局。退出设备模拟再按一次 `Ctrl + Shift + M`。

手机端书架默认优先展示书单，点击「筛选与排序」展开全部筛选条件；展开后可继续点击「收起筛选」。这是在同一个页面内完成的响应式排列，不是另一套手机页面。

### 4.5 测试

```bash
npm run typecheck   # TypeScript 严格检查
npm test            # Vitest：73 项
npm run e2e         # Playwright：14 项，覆盖 375/390/430/768/1024/1366
npm run sample      # 重新生成 public/sample-data.json
```

Playwright 配置会自动检测系统 Chromium；没有系统 Chromium 时使用 Playwright 自带浏览器。首次在其他机器运行 E2E 前执行：

```bash
npx playwright install chromium
```

---

## 5. 示例数据

首次打开是空状态。两种加载方式：

1. 首页点击「加载示例数据」，确认后写入 8 本书、14 条阅读记录、8 条笔记、2 个目标。
2. 「设置与数据」→「导入 JSON 备份」→ 选择 `public/sample-data.json`。

示例数据特征：

- 8 本书：西游记、朝花夕拾、骆驼祥子、水浒传、海底两万里、昆虫记、苏东坡传、红星照耀中国
- 购书状态：已购买 5、借阅 1、电子版 1、未购买 1
- 阅读状态：已读完 1、正在阅读 3、未开始 3、暂时搁置 1
- 14 条阅读记录，正常阅读累计 710 页；最近阅读日为示例生成日的前一天
- 2 个目标：本周 120 页、本月 400 页
- 所有示例实体带 `isDemo: true`，页面顶部显示「演示」横幅，并提供「清除演示数据」

示例数据日期是按生成当天动态计算的。需要刷新日期时运行 `npm run sample`。

---

## 6. 核心业务规则

### 6.1 每次阅读独立记录

正常阅读条件：

```text
currentPage < endPage <= totalPages
startPage = currentPage
pagesRead = endPage - startPage
```

保存后新增一条独立的 `ReadingSession(type = "normal")`，同时由所有会话重算 `book.currentPage`，不覆盖历史。同一天同一本书可以有多条记录。

### 6.2 页码异常

| 输入 | 处理 |
| --- | --- |
| `endPage > totalPages` | 提示不能超过总页数，保存按钮禁用 |
| `endPage === currentPage` | 提示「页码未变化，不生成阅读记录」，保存按钮禁用 |
| `endPage < currentPage` | 切换「更正页码」流程，必须填写原因；生成 `type = "correction"`，`pagesRead = 0`；不计累计页数、不计日历、不计阅读天数、不计最近阅读 |
| 未来日期 | 拒绝保存，提示不能晚于今天 |
| 重复点击保存 | 表单提交中禁用按钮；Repository 串行队列 + 二次校验，第二次会因页码已变化而被拒绝，不会生成重复记录 |

### 6.3 读完确认

当正常阅读把当前页推进到总页数时，进度页会弹出「已经读到最后一页了」确认框。可以选择「稍后再确认」，此时书籍详情显示提醒和「确认已读完」按钮。只有确认后才进入「已读完」并记录完成时间；未确认时仍保留「正在阅读」。

### 6.4 阅读日历

- 只有 `type = "normal"` 的记录产生活动。
- 同一天多条正常记录按天汇总页数和分钟数，但点击日期可查看逐条明细。
- 更正记录、打开应用、浏览书架、编辑书籍都不产生日历活动。
- 强度按当天新增页数分 1–4 级；今天描边，未来日期置灰，跨月日期弱化。

### 6.5 统计口径

- 累计阅读页数：所有正常阅读记录的 `pagesRead` 之和。
- 本周/本月阅读页数：按周一为一周起点、自然月为月起点，只统计正常记录。
- 阅读天数：有正常记录的日期去重数。
- 停滞：默认 14 天没有正常阅读记录；未开始、暂时搁置不计入停滞。
- 已购长期未开始、老师指定未购买、计划临近但进度落后由 `attention.ts` 统一计算。
- 所有统计都从当前 `AppData` 实时计算，不存在写死的展示数字。

### 6.6 删除与导入

- 删除书籍二次确认，并级联删除该书阅读记录、笔记、关联计划。
- JSON 导入先校验，显示书籍/记录/笔记/计划数量，确认后**整体覆盖**，不做合并。
- 导出包含书籍、阅读记录、笔记、计划、设置，带 `app`、`schemaVersion`、`exportedAt`。
- 导入会重算 `currentPage` 和 `pagesRead`，不信任文件里的派生值。

---

## 7. 数据模型

| 实体 | 关键字段 | 说明 |
| --- | --- | --- |
| `Book` | `id, title, author, cover, totalPages, currentPage, source, requirement, recommendedAt, plannedFinishAt, purchaseStatus, readingStatus, completedAt, isDemo, createdAt, updatedAt` | `currentPage` 是派生缓存，由会话重算 |
| `ReadingSession` | `id, bookId, date, startPage, endPage, pagesRead, durationMinutes, chapter, summary, type, correctionReason, createdAt` | `type` 为 `normal` 或 `correction` |
| `ReadingNote` | `id, bookId, type, title, chapter, page, quote, content, tags, createdAt, updatedAt` | 笔记必须关联书籍 |
| `ReadingGoal` | `id, periodType, targetPages, startDate, endDate, bookId, createdAt, updatedAt` | 周/月目标，可选关联书籍 |
| `AppSettings` | `studentName, grade, term, stagnationDays, schemaVersion, demoDataLoaded` | 单浏览器本地设置 |

派生规则集中在本目录：

- `domain/progress.ts`：`recomputeBook` / `recomputeAll`
- `domain/stats.ts`：首页与家长统计
- `domain/calendar.ts`：月网格与按天明细
- `domain/attention.ts`：需要关注
- `domain/backup.ts`：备份校验、迁移、重算

---

## 8. Repository 与 Supabase 预留

UI 只通过 `ReadingRepository` 访问数据：

```ts
export interface ReadingRepository {
  init(): Promise<void>;
  getSnapshot(): AppData;
  listBooks(): Promise<Book[]>;
  createBook(input: CreateBookInput): Promise<Book>;
  addNormalSession(input: CreateNormalSessionInput): Promise<ReadingSession>;
  addCorrection(input: CreateCorrectionInput): Promise<ReadingSession>;
  exportBackup(): Promise<BackupEnvelope>;
  importBackup(payload: unknown): Promise<ImportResult>;
  // ...
}
```

实现：

- `IndexedDbRepository`：第一阶段实际使用。数据库 `reading-workbench`，对象仓库 `state`，键 `app-data`。
- `InMemoryRepository`：测试使用，不落盘。
- `SupabaseRepository`：第二阶段占位。当前所有方法明确抛出「第二阶段接入」错误，不会发起网络请求。
- `RepositoryProvider` 支持注入实现，未来切换 Supabase 不需要改页面。

第二阶段建议的 Supabase 表：`books`、`reading_sessions`、`reading_notes`、`reading_goals`、`app_settings`，所有表带 `family_id` / `student_id`，读取时按家庭隔离，写入时保留 `created_at` 并使用数据库事务或 RPC 维护派生值。当前阶段**没有**创建这些表，也没有云同步。

---

## 9. 页面截图

截图目录：`screenshots/` 与 `screenshots/responsive/`。全部使用示例数据、Chromium 真实渲染；手机视口包括 375×812、390×844、430×932，平板 768×1024，桌面 1024×768、1280×900、1366×900。

### 9.1 手机 390px

| 首页 | 书架 | 书籍详情 |
| --- | --- | --- |
| ![](screenshots/mobile-01-home.png) | ![](screenshots/mobile-02-shelf.png) | ![](screenshots/mobile-03-book-detail.png) |

| 更新进度 | 阅读日历 | 读书笔记 |
| --- | --- | --- |
| ![](screenshots/mobile-04-progress.png) | ![](screenshots/mobile-05-calendar.png) | ![](screenshots/mobile-06-notes.png) |

| 家长视图 | 阅读计划 | 设置与数据 |
| --- | --- | --- |
| ![](screenshots/mobile-07-parent.png) | ![](screenshots/mobile-08-plan.png) | ![](screenshots/mobile-09-settings.png) |

| 空状态 | 添加书籍 | 新增笔记 |
| --- | --- | --- |
| ![](screenshots/mobile-00-empty.png) | ![](screenshots/mobile-10-book-form.png) | ![](screenshots/mobile-06b-note-form.png) |

<details>
<summary>展开：表单底部、家长视图下半部分、数据管理</summary>

| 更新进度底部 | 添加书籍底部 | 家长视图下半部分 |
| --- | --- | --- |
| ![](screenshots/mobile-04b-progress-bottom.png) | ![](screenshots/mobile-10b-book-form-bottom.png) | ![](screenshots/mobile-07b-parent-bottom.png) |

| 首页下半部分 | 设置数据管理 |
| --- | --- |
| ![](screenshots/mobile-01b-home-bottom.png) | ![](screenshots/mobile-09b-settings-data.png) |

| 读完确认弹窗 | 稍后确认后的详情提醒 |
| --- | --- |
| ![](screenshots/mobile-11-finish-prompt.png) | ![](screenshots/mobile-12-finish-reminder.png) |

| 书架筛选展开 |
| --- |
| ![](screenshots/mobile-02c-shelf-filters.png) |

</details>

### 9.2 响应式对照

同一套代码在六个视口下的实际运行截图：

| 375px 手机 | 390px 手机 | 430px 手机 |
| --- | --- | --- |
| ![](screenshots/responsive/375-home.png) | ![](screenshots/responsive/390-home.png) | ![](screenshots/responsive/430-home.png) |

| 768px 平板 | 1024px 桌面 | 1366px 桌面 |
| --- | --- | --- |
| ![](screenshots/responsive/768-home.png) | ![](screenshots/responsive/1024-home.png) | ![](screenshots/responsive/1366-home.png) |

手机书架列表（筛选默认收起，优先展示书单）：

| 375px | 390px | 430px |
| --- | --- | --- |
| ![](screenshots/responsive/375-shelf.png) | ![](screenshots/responsive/390-shelf.png) | ![](screenshots/responsive/430-shelf.png) |

书架筛选展开后，chip 自动换行，不裁切、不横向溢出：

| 390px 筛选展开 | 768px 平板书架 |
| --- | --- |
| ![](screenshots/responsive/390-shelf-filters.png) | ![](screenshots/responsive/768-shelf.png) |

公网预览地址在 390px 下实际加载示例数据后的截图：

![](screenshots/responsive/public-390-home.png)

### 9.3 桌面 1280px

| 首页 | 书架 |
| --- | --- |
| ![](screenshots/desktop-01-home.png) | ![](screenshots/desktop-02-shelf.png) |

| 家长视图 | 阅读日历 |
| --- | --- |
| ![](screenshots/desktop-03-parent.png) | ![](screenshots/desktop-04-calendar.png) |

桌面宽度 ≥1024px 时显示左侧导航；手机宽度显示底部 4 Tab；768–1023px 平板使用居中底部 Tab。所有页面无横向溢出。

---

## 10. 测试与验收

完整报告见 [`docs/TEST-REPORT.md`](docs/TEST-REPORT.md)，阶段汇报见 [`docs/STAGE2-REPORT.md`](docs/STAGE2-REPORT.md)。

最近一次结果：

```text
npm run typecheck   PASS（0 错误）
npm test            PASS（9 个测试文件，73 项）
npm run build       PASS
npm run e2e         PASS（14 项，Chromium，覆盖 375/390/430/768/1024/1366）
```

E2E 覆盖：

1. 书架 8 本书、老师指定筛选、未购买筛选、搜索、清除筛选；手机筛选面板展开/收起
2. 20 + 30 + 25 = 75 页逐次记录、101 超限、75 同页、70 更正、读完确认
3. 日历显示真实 100 页记录；今天无记录，打开应用不打卡
4. 笔记新增、编辑、删除
5. 家长统计 710 页/8 笔记；导出、清空、导入、刷新后仍保留
6. 390px 全部主页面无横向溢出；桌面侧边栏；Tab 切换回到顶部
7. 375/390/430/768/1024/1366 视口矩阵：手机 4 Tab、平板居中 Tab、桌面侧栏、书架 1/2/3 列、统计 2/4 列、筛选面板行为
8. 首页与家长视图全部统计卡片逐一点击，目标页数量/页数与卡片数字一致
9. 同一本书连续 20+30+25 页及次日补录，书籍进度、首页、家长、历史、日历全部一致
10. 笔记与书籍双向关联，JSON 备份清空恢复后关联与统计保持
11. 浏览器完全关闭后重新打开，IndexedDB 数据仍在
12. 390px/768px/1366px 最新验收截图自动采集

---

## 11. 已知问题与技术限制

完整清单见 [`docs/KNOWN-ISSUES.md`](docs/KNOWN-ISSUES.md)。

1. **仅本地数据**：IndexedDB 是单浏览器存储，不支持跨设备、跨浏览器同步。换设备、清缓存、无痕模式都可能丢数据。请导出 JSON。
2. **无登录与权限隔离**：家长视图只是视图切换，任何打开页面的人都能看到和修改全部数据。第二阶段才做家庭账号和 RLS。
3. **无 Supabase**：`SupabaseRepository` 只是占位，未建表、未发请求、未配置环境变量。
4. **不是可安装 PWA**：没有 Service Worker、离线缓存、安装引导。当前是响应式 Web 原型；PRD 中「家庭共享 PWA」属于后续阶段。
5. **无真实书封**：封面使用 PRD 色板纯色块 + Emoji/首字，不依赖网络图片，也没有上传图片。
6. **原生日期输入的显示格式随浏览器 locale**：存储和计算统一为 `YYYY-MM-DD`，但 Chromium 在部分 Linux 环境显示为 `MM/DD/YYYY`（截图中可见）。中文系统浏览器通常会显示中文日期格式。
7. **E2E 只在 Chromium 跑过**：Safari、Firefox、旧版 Android WebView 未做自动化回归；IndexedDB 在 Safari 无痕模式可能受限。
8. **无分页/虚拟列表**：数据量按家庭单学生设计；上千条记录时书架/笔记仍一次性渲染，未做性能优化。
9. **导入是整体覆盖，不是合并**：没有冲突解决、去重或版本合并。导入前会显示概要并要求确认。
10. **时间以设备本地时钟为准**：没有服务器时间校正；设备时间错误会影响「今天」「本周」「未来日期」判断。
11. **同毫秒写入**：阅读记录重放按 `createdAt` 升序；同一毫秒内保持数组插入顺序，避免随机 id 打乱。若未来接入 Supabase，应改用数据库序列或服务端时间。
12. **示例数据日期会过期**：`public/sample-data.json` 是生成时相对当天写入的；需要最新日期时运行 `npm run sample`。
13. **截图是示例数据**：截图中的「演示」横幅、日期、书籍均为示例，不是真实用户数据。
14. **表单底部按钮需要滚动**：长表单（添加书籍、更新进度）的保存按钮在表单底部，手机需要向下滚动；按钮本身可正常点击，E2E 已覆盖。
15. **弹窗焦点管理**：弹窗支持 Escape、遮罩关闭和 `aria-modal`，但没有完整 focus trap；键盘 Tab 可能移出弹窗。触屏和鼠标操作不受影响。
16. **开发服务器缓存**：Vite 在极短时间连续改多个 CSS/TS 文件时可能短暂提供旧模块；遇到样式不更新时重启 `npm run dev`。生产构建不受影响。
17. **手机截图是 Chromium 视口模拟**：已在 375/390/430/768/1024/1366 CSS 视口下自动化验证，但未做 iPhone Safari / Android 真机回归；iOS 安全区、字体渲染和 Safari 无痕 IndexedDB 限制仍需真机复核。

---

## 12. PRD 验收对照

| PRD 要求 | 状态 | 位置/说明 |
| --- | --- | --- |
| 首页概览、继续阅读、最近阅读、日历摘要、关注 | 通过 | `HomePage` |
| 书架列表、搜索、来源/购书/阅读状态筛选、排序 | 通过 | `ShelfPage` |
| 添加/编辑书籍全部字段 | 通过 | `BookFormPage` |
| 书籍详情、进度、历史、笔记、更新入口 | 通过 | `BookDetailPage` |
| 更新进度、本次新增与完成率预览 | 通过 | `ProgressPage` + `ProgressForm` |
| 阅读日历真实记录、点击明细、不自动打卡 | 通过 | `CalendarPage` + `MonthGrid` |
| 笔记增删改查、8 种类型 | 通过 | `NotesPage` + `NoteFormPage` |
| 家长统计全部指标 | 通过 | `ParentPage` + `stats.ts` |
| JSON 导出/导入、示例数据、清空二次确认 | 通过 | `SettingsPage` + `backup.ts` |
| 每次阅读独立记录 | 通过 | `addNormalSession` 单元测试 + E2E |
| 页码倒退走更正、原因必填、不计页数/日历 | 通过 | `ProgressForm` + `addCorrection` |
| 页码超限、同页不生成记录 | 通过 | 表单校验 + 仓储校验 + E2E |
| 达到总页数提示确认读完 | 通过 | `ProgressPage` 自动弹窗 + 详情提醒 |
| 14 天停滞、排除未开始/搁置 | 通过 | `attention.ts` 单测 |
| 390px 无横向溢出 | 通过 | Playwright 全部主页面 |
| 375/430 手机、768 平板、1024/1366 桌面响应式 | 通过 | Playwright 视口矩阵 + 响应式截图 |
| 刷新后保留 | 通过 | IndexedDB + E2E 刷新断言 |
| 统计来自同一数据源、不写死 | 通过 | 所有统计由 `AppData` 计算 |
| 删除书籍二次确认并级联 | 通过 | `BookDetailPage` + `deleteBook` 单测 |
| 备份带 schemaVersion | 通过 | `BackupEnvelope` |
| 示例数据明确标记 | 通过 | `isDemo` + 演示横幅 |

---

## 13. 交付物清单

- [x] 完整可运行源代码
- [x] README 与启动步骤
- [x] 示例数据 JSON：`public/sample-data.json`
- [x] 手机与桌面预览方式
- [x] 手机 390px 与桌面 1280px 截图：`screenshots/`
- [x] 完整测试报告：`docs/TEST-REPORT.md`
- [x] 阶段汇报：`docs/STAGE2-REPORT.md`
- [x] 已知问题和技术限制（本文第 11 节）
