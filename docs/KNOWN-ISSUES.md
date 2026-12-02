# 已知问题与技术限制

本文件对应 PRD v2.0 第一阶段交付。以下项目不代表已实现功能，也未计入自动化测试通过项。

## 1. 数据与后端

| 项目 | 状态 | 说明 |
| --- | --- | --- |
| Supabase 接入 | 未实现 | 第一阶段明确不接后端；`src/data/supabase-repository.ts` 仅为占位，不发起网络请求 |
| 家庭云同步 / 多设备同步 | 未实现 | 数据只保存在当前浏览器 IndexedDB |
| 登录、家庭账号、RLS 权限隔离 | 未实现 | 家长视图只是界面视图切换，不是真实权限控制 |
| 服务器时间校正 | 未实现 | 今天、本周、本月和未来日期判断均使用设备本地时钟 |
| JSON 合并导入 | 未实现 | 只支持整体覆盖导入，没有冲突合并或去重 |

## 2. 浏览器与平台

| 项目 | 状态 | 说明 |
| --- | --- | --- |
| PWA 安装 / Service Worker / 离线缓存 | 未实现 | 当前是响应式 Web 原型，不是可安装 PWA |
| Safari / Firefox 自动化 | 未测试 | Playwright 只覆盖 Chromium |
| iPhone Safari / Android 真机 | 未测试 | 只做 Chromium CSS 视口模拟，未验证 iOS 安全区和 Safari 无痕 IndexedDB |
| 弹窗 focus trap | 未实现 | 支持 Escape、遮罩关闭和 `aria-modal`，但 Tab 可能移出弹窗 |
| 原生日期输入格式 | 受浏览器影响 | 存储统一为 `YYYY-MM-DD`，显示格式随浏览器 locale 变化 |

## 3. 功能与性能边界

| 项目 | 状态 | 说明 |
| --- | --- | --- |
| 真实书封上传 | 未实现 | 使用 PRD 色板纯色块 + Emoji/首字 |
| 视觉像素回归 | 未实现 | 截图用于人工检查，没有 baseline diff |
| 大数据量性能 | 未测试 | 按单家庭/单学生规模设计，没有分页或虚拟列表 |
| 示例数据长期有效 | 未保证 | `public/sample-data.json` 按生成日相对计算；过期后运行 `npm run sample` |
| 本地数据丢失风险 | 存在 | 清理站点数据、换浏览器、无痕模式都可能丢数据；需要导出 JSON 备份 |
| 截图环境字体 | 依赖测试环境 | 本轮截图环境安装了 Noto CJK 与 Noto Color Emoji；其他环境可能显示不同字体 |

## 4. 数据存储说明

- 当前使用浏览器 IndexedDB，数据库由 `src/data/indexeddb-repository.ts` 管理。
- UI 不直接读写 IndexedDB，统一通过 `ReadingRepository` 接口和 `BaseRepository` / `IndexedDbRepository` 访问。
- `InMemoryRepository` 用于单元测试。
- `SupabaseRepository` 是未来接入占位，第一阶段不参与运行。
- 清除浏览器站点数据或换设备不会自动迁移数据；请先在「设置与数据」导出 JSON 备份。
