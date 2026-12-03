# 教师工作台（Teacher Workbench）项目计划

> 来源：2026-12-03 方案 v7 决策文档，2026-12-04 落库并补充当前落地状态。
> 维护规则：每完成一个阶段，更新下方「里程碑与状态」表的「状态」「备注」两列；不改写既有结论。
> 本文件属于脚手架仓库 A（`fzxdf-baseframe`），工作台仓库 B（`fzxdf-workbench`）派生后自动继承。

## 1. 项目定位

面向信息学/编程课的本地学习与教研工作台，基于 Electron + React 构建，采用「微内核 + 编译期功能模块」架构。

- 学生端：稳定写代码、跑样例、提交 OJ、复盘错误。
- 教师端：基于 OJ 已有的团队训练/比赛/题库数据做讲评与成绩分析。
- 教研端：沉淀题目、讲评模板、错因标签与班级学情。

第一阶段**不新增服务器**。学生与教师的同步只依赖 OJ 原生能力（团队训练、团队比赛、团队题库、提交记录、榜单、评测结果）；OJ 无法承载的实时在线状态、课堂遥测、过程数据上报不在本阶段范围。

关键业务事实：**班级与团队不是同一概念**。每个班级对应一个团队，但团队不一定对应班级。上课用团队训练，考试用团队比赛，卷子练习用团队题库。因此班级负责教学组织与学情归因，团队负责 OJ 资源与活动承载。

## 2. 决策汇总

| 项 | 结论 |
|---|---|
| 仓库 A（脚手架） | `https://github.com/luye45/fzxdf-baseframe`，GitHub Template Repository |
| 仓库 B（工作台） | `https://github.com/luye45/fzxdf-workbench`，从 A 派生并保留 `upstream` |
| OJ 策略 | 先嵌网页版 OJ（`code.xdf.cn/oj`），后续用 JS 注入增强；第一阶段不自研 OJ API |
| 包管理 | pnpm，锁文件必提交，两仓各自独立 lockfile |
| 架构 | 微内核 + 编译期功能模块，不做运行时插件系统 |
| 平台 | 先 macOS，Windows 预留 |
| 主题 | 默认跟随系统，支持浅色/深色切换 |
| 名单 | 本地建班 + 绑定 OJ 团队 |
| 脚手架脚本 | tsx |

## 3. 双仓库策略

### 仓库 A：fzxdf-baseframe（本仓库）

只提供通用能力，不含新东方业务。内容包括：core 内核、模块契约、registry、create-feature 脚手架、AI skill、设计 token、示例模块、构建配置。

```
fzxdf-baseframe/
├─ package.json / pnpm-lock.yaml
├─ electron.vite.config.ts / electron-builder.yml
├─ src/
│  ├─ core/        # contract / registry / navigation / ipc-bus / store / shell / ui
│  ├─ main/core/   # context / db / credentials / jwt / logger / oj-view / source
│  ├─ preload/
│  ├─ features/_example/
│  └─ shared/
├─ scripts/create-feature.ts
└─ skills/add-feature-module/SKILL.md
```

### 仓库 B：fzxdf-workbench（工作台）

从 A 模板派生，`upstream` 指向 A。业务模块放在 `src/features/oj|schedule|resources|supervise|credentials|settings/`，主进程实现在 `src/main/features/<id>/{handlers,source}`。

### 同步纪律

- core 变更只在 A 做；B 通过 `git fetch upstream && git merge upstream/main` 同步。
- 业务模块只在 B 加，不回灌 A；通用能力提炼后再上移。
- A 保持精简，不携带任何新东方业务代码。

## 4. 架构边界

- `core` 只做通用能力，不含业务；`feature` 自包含 UI + store + adapter + IPC，实现统一契约并静态注册。
- 依赖单向：feature → core 公开 API；feature 之间零依赖；core 不 import feature。
- 不做运行时插件系统（无 SDK、沙箱、信任、市场）。

模块契约（`src/core/contract.ts`）：

```ts
export interface FeatureModule {
  id: string
  name: string
  icon: LucideIcon
  order?: number
  description?: string
  requiresCredentials?: string[]
  routes: RouteDefinition[]
  nav: NavItem[]
  commands?: CommandDefinition[]
  settings?: SettingsSection
  credentials?: CredentialSpec[]
  enabled?: boolean
}
```

装配方式（`src/core/registry.ts`）：静态 import 各模块，汇总 `modules`、`getModule`、`getRoute`、`allCommands`、`credentialSpecs`、`requiredCredentialSources`。

新增模块：`pnpm tsx scripts/create-feature.ts <id> <名称>` 生成 `src/features/<id>/` 与 `src/main/features/<id>/`，并幂等写入两个 registry；`--remove` 回滚。

## 5. 技术栈

React 19 + Zustand + TypeScript strict + pnpm + Tailwind 4 + TanStack Table/Virtual + Recharts + lucide-react + better-sqlite3 + electron-store + safeStorage + electron-builder/updater + vitest。

OJ 用 Electron `WebContentsView` 嵌网页版，不重绘 OJ 页面。

## 6. UI 设计要点

- 参考 Linear/Raycast 的克制质感；浅色为主，深色可切换，默认跟随系统。
- 主色沉稳靛蓝，4px 栅格。
- 窗口骨架：38px 标题栏（Cmd+K + 凭证灯）、220px 可折叠侧栏、内容区、28px 状态栏。
- 交互：Cmd+K 命令面板、抽屉详情、键盘导航、统一空/加载/错误态。
- 凭证缺失、过期或校验失败时，对应模块在侧栏置灰，命令面板隐藏其入口。

## 7. 数据模型

迁移 v1 建表：`credentials`、`lessons`、`problems`、`submissions`、`problem_sets`、`user_problem_status`、`classes`、`supervisions`、`resources`、`oj_tabs`。

第一阶段 OJ 相关表只建不用，网页版自管数据，为后续注入/自研预留。

## 8. 核心模块要点

- **OJ 模块（第一阶段）**：`WebContentsView` 加载 `https://code.xdf.cn/oj`；独立 `persist:oj` 会话；多标签；预留注入点；不做 API 适配与学情聚合。
- **OJ 模块（后续）**：JS 注入增强（题面优化、数据抓取、快捷操作）→ 必要时切自研 API → 班级学情矩阵。
- **凭证中心**：健康面板；非 OJ 的 JWT 扫本地缓存续期；E2 Cookie 用 refreshToken；失败降级到登录引导。OJ 凭证由网页版自管，不纳入凭证中心。
- **课表**：Roombox + 高中工作台三视图合并，本地缓存。
- **资源库**：亿方云 + iTeach 统一搜索，只读优先。
- **督课**：评价草稿 → 用户确认 → 提交；依赖 ego lite 会话，模块内提供「去 ego lite 登录」引导。

OJ 接口契约（后续自研时参考，第一阶段不实现）：

- 基址 `https://code.xdf.cn/api/oj`，`Authorization` 用裸 JWT（无 `Bearer `）。
- HTTP 200 仍可能业务失败，必须同时检查响应体 `status === 200`。
- 登录：钉钉扫码 → `e2mf` → `POST /loginByE2` → 响应头 `Authorization` 取 JWT；出现 `refresh-token` 时用同一响应的 `Authorization` 替换旧 token。
- `pid` 陷阱：题目详情/提交体用字符串展示 ID；`get-user-problem-status` 的 `pidList` 用数字 pid。
- 提交体默认 `platform=2`、`cid=0`；训练带 `tid`，比赛带 `cid`，团队带 `gid`；提交列表查询参数名 `problemID`。
- 带 `+0000` 的时间按 UTC 解析，界面统一显示 `Asia/Shanghai`。
- 团队题库没有成员完成度接口，学情只对训练/比赛聚合。

## 9. 安全边界

- JWT / 密码 / `e2mf` 仅经 `safeStorage` 加密写入用户数据目录；加密不可用时拒绝保存，绝不回退明文。
- SQLite 只存业务数据，不存明文凭证。
- 日志经 `electron-log` 输出前对 token / Cookie / password / e2mf / JWT 形态字符串脱敏。
- 退出登录清凭证与 OJ 独立会话，保留本地草稿、课表缓存与督课运行记录。
- 凭证失效只让对应模块置灰，不影响应用整体。
- OJ 注入只读 DOM、稳定选择器、try/catch 降级，绝不截取或外传 token/Cookie；不注入任何提交自动化。
- 写操作必须「草稿 → 用户确认 → 执行」。

## 10. 里程碑与状态

| 阶段 | 仓库 | 内容 | 状态 | 备注 |
|---|---|---|---|---|
| 0 | A | 脚手架 / core / registry / create-feature / skill / 示例 / 设计 token | 完成 | initial commit + GitHub 私有模板仓库已推送；`electron-vite build` 与 30 项测试通过；dmg/zip 留待阶段 6 |
| 1 | B | 派生 workbench；SQLite + 凭证模块 + 加密续期 + 健康面板 | 完成（webview 范围内） | B 已派生并配置 `upstream`；SQLite、safeStorage 凭证、健康面板、模块置灰、健康状态 60s 轮询均落地；OJ 凭证按设计由网页自管，不做 token 续期 |
| 2 | B | 适配器基座 + 课表 + 今日 Dashboard | 完成 | `LessonSource`/`ResourceSource` 基座 + `ScheduleRepository`（课次/班级/团队绑定）+ 周视图课表页 + 今日 Dashboard 落地 |
| 3 | B | OJ webview 容器（网页版 + 多标签 + 独立会话 + 注入点预留） | 完成 | 主进程 `OjViewManager`（多标签、open/close/activate、bounds/可见性、SQLite 标签持久化）+ 渲染层工具栏/地址栏/标签条 + 独立 `persist:oj` 会话 + URL 白名单 + `inject()` 预留 |
| 4 | B | 教学资源库模块 | 完成（本地索引） | `ResourcesRepository`（本地/亿方云/iTeach 来源、收藏）+ 资源库页；外部源同步留待接入具体服务 |
| 5 | B | 督课 + 评价草稿确认 | 完成（本地草稿流） | `SupervisionRepository` 草稿 → 提交确认流 + 督课页；wowctv/ego lite 接入留待具体服务 |
| 6 | B | Cmd+K / 主题 / 打磨 / 签名打包 / 文档 | 进行中 | Cmd+K、主题切换、README、PLAN 已完成；签名、公证、dmg/zip 分发待做 |
| 后续 | A/B | OJ JS 注入 → 自研 API → 班级学情；Windows；旧项目迁移 | 未开始 | — |

## 11. 当前仓库已落地

- 微内核骨架：契约（含 `fullBleed` 路由）、静态 registry、hash 路由、命令面板、侧栏、标题栏、状态栏、UI 原语与设计 token。
- SQLite：better-sqlite3，WAL 模式，v1 迁移建 10 张表；迁移逻辑抽到 electron-free 的 `db-schema.ts` 便于单测。
- 凭证：safeStorage 加密 vault、JWT 过期时间解析、按 source 聚合健康状态、设置页录入/清除凭证、60s 健康轮询。
- 模块置灰：`requiresCredentials` 声明 + 健康状态映射，侧栏置灰、命令面板隐藏。
- OJ 容器：独立 `persist:oj` 会话、`*.xdf.cn` https 白名单、多标签工具栏/地址栏/标签条、标签持久化、`inject()` 预留入口、退出清会话。
- 业务模块：今日 Dashboard、课表（课次/班级）、督课（草稿→确认→提交）、资源库（本地索引/收藏）。
- 修复：IPC `guard` 之前把 Electron 事件透传给 payload 处理器，导致凭证保存/OJ 导航/bounds 读错参数；现已修正并加回归测试。
- 测试：30 项（A 脚手架）/ 38 项（B 工作台）通过，覆盖凭证状态、JWT、URL 白名单与归一化、脱敏、registry、模块置灰、schema 与三类仓储。

## 12. 下一步执行顺序

1. 阶段 6 收尾：应用图标/名称打磨、签名与公证、mac dmg/zip 分发、分发文档。
2. 接入真实外部服务：亿方云/iTeach 资源同步、wowctv/ego lite 督课会话（按各服务接口补齐）。
3. OJ 注入增强（只读 DOM、稳定选择器、失败降级），必要时评估自研 API。
4. Windows 兼容性验证与打包。
5. 旧项目 features 迁移与重构。

## 13. 明确不做

- 不新增独立后端服务；客户端只访问 OJ 既有接口、OJ 网页与本地文件/SQLite。
- 不做运行时插件系统（SDK、沙箱、trust、marketplace）。
- 不接管 OJ 凭证、不直调 OJ API、不自动提交。
- 不在客户端自造「班级作业」概念；所有活动入口经团队资源进入。
- OJ 无法提供数据的教师端能力，本阶段不实现（如实时在线、过程级学情）。
