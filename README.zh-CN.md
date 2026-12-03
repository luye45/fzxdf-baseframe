# 教师工作台脚手架（fzxdf-baseframe）

微内核 + 编译期功能模块的 Electron 脚手架。仓库 A 只提供通用能力，不含新东方业务；工作台 `fzxdf-workbench` 从本模板派生。

项目计划见 [PLAN.md](PLAN.md)。

- React 19 + TypeScript strict + Zustand + Tailwind 4
- Electron 42 + electron-vite + electron-builder
- better-sqlite3（WAL + 迁移）、safeStorage 凭证加密、electron-log 脱敏
- 设计 token：浅色为主、深色切换、默认跟随系统、4px 栅格、靛蓝主色

## 快速开始

```bash
pnpm install
pnpm dev
```

常用脚本：

| 命令 | 说明 |
|---|---|
| `pnpm dev` | 启动 Electron 开发环境 |
| `pnpm typecheck` | 渲染层 + 主进程类型检查 |
| `pnpm test` | Vitest 单元测试 |
| `pnpm build:dir` | 构建并产出未打包目录 |
| `pnpm package:mac` | 构建并产出 macOS dmg / zip（未签名） |

## 目录结构

```
src/
├─ core/                 # 渲染层内核
│  ├─ contract.ts        # FeatureModule 契约
│  ├─ registry.ts        # 静态模块注册表
│  ├─ navigation.ts      # hash 路由
│  ├─ ipc-bus.ts         # 渲染层 IPC 封装
│  ├─ store.ts           # shell store（主题、侧栏、命令面板）
│  ├─ ui.tsx             # 设计 token 之上的 UI 原语
│  └─ shell/             # TitleBar / Sidebar / StatusBar / CommandPalette / AppShell
├─ main/
│  ├─ index.ts           # 主进程入口（DB → 凭证 → IPC → 窗口）
│  ├─ registry.ts        # 主进程功能注册表
│  ├─ core/              # context / db / credentials / jwt / logger / oj-view / source
│  └─ features/          # 主进程功能实现
├─ preload/index.ts      # contextBridge: window.fzxdf
├─ features/_example/    # 示例模块（路由 + 页面 + 设置 + 凭证声明）
├─ features/_settings/   # 通用设置页（主题 + 凭证健康 + 模块设置区）
└─ shared/               # IPC 通道、共享类型、URL 白名单、脱敏、凭证状态
scripts/create-feature.ts
skills/add-feature-module/SKILL.md
```

## 新增模块

```bash
pnpm tsx scripts/create-feature.ts <id> <名称> --dry-run   # 预览
pnpm tsx scripts/create-feature.ts <id> <名称>             # 生成
pnpm typecheck
```

脚本会创建 `src/features/<id>/` 与 `src/main/features/<id>/`，并幂等写入两个 registry；`--remove` 可回滚。

## 架构边界

- 依赖单向：feature → core 公开 API；feature 之间零依赖；core 不 import feature。
- 模块通过 `FeatureModule` 声明 routes / nav / commands / settings / credentials，由 registry 静态装配。
- 不做运行时插件系统（无 SDK、沙箱、信任、市场）。

## 安全边界

- JWT / 密码 / `e2mf` 仅经 `safeStorage` 加密写入用户数据目录；加密不可用时拒绝保存，绝不回退明文。
- SQLite 只存业务数据，不存明文凭证。
- 日志经 `electron-log` 输出前对 token / Cookie / password / e2mf / JWT 形态字符串脱敏。
- 退出登录清凭证与 OJ 独立会话，保留本地草稿、课表缓存与督课运行记录。
- 凭证失效只让对应模块置灰，不影响应用整体。

## OJ 网页容器（阶段 3）

- 使用 Electron `WebContentsView` 加载 `https://code.xdf.cn/oj`，独立 `persist:oj` 会话。
- 应用不接管 OJ 凭证、不直调 OJ API、不自动提交。
- 导航白名单仅允许 `*.xdf.cn` 的 https 地址，其余外链交给系统浏览器。
- `inject()` 为预留入口，默认不调用；注入必须只读 DOM、稳定选择器、try/catch 降级，绝不截取或外传 token/Cookie。

## 数据模型

迁移 v1 建表：`credentials`、`lessons`、`problems`、`submissions`、`problem_sets`、`user_problem_status`、`classes`、`supervisions`、`resources`、`oj_tabs`。第一阶段 OJ 相关表只建不用。

## 打包

`pnpm package:mac` 使用 `electron-builder.yml`，当前 `mac.identity: null` 产出未签名 dmg/zip；签名与公证在阶段 6 接入。打包资源说明见 `build/README.md`。
