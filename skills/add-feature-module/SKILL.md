# add-feature-module

向 `fzxdf-baseframe` 或派生工作台添加一个自包含功能模块。

## 步骤

1. **确认需求**：明确模块 id（kebab-case）、中文名称、入口路由、需要的 IPC / 凭证。
2. **跑脚手架**：
   ```bash
   pnpm tsx scripts/create-feature.ts <id> <名称> --dry-run
   pnpm tsx scripts/create-feature.ts <id> <名称>
   ```
3. **填契约**：编辑 `src/features/<id>/module.ts`，补全 routes、nav、commands、settings、credentials。
4. **接数据源**：
   - 渲染层只经 `src/core/ipc-bus.ts` 调 IPC，不直接拿 Node/Electron 能力。
   - 主进程在 `src/main/features/<id>/handlers.ts` 注册 handler，必要时实现 `LessonSource` / `ResourceSource`。
   - 凭证只能通过 `CredentialVault.save` 写入 safeStorage 密文。
5. **类型检查**：`pnpm typecheck`，再跑 `pnpm test`。

## 约束

- feature 之间零依赖；core 不 import feature。
- 不把 token / Cookie / e2mf 写入日志、错误信息或 SQLite 明文。
- OJ 相关能力只做网页容器与只读注入，不做自动提交。
- 写操作必须「草稿 → 用户确认 → 执行」。
