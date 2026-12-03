# build

`electron-builder.yml` 引用的打包资源目录：

- `icon.icns`：macOS 图标
- `icon.ico`：Windows 图标
- `icon.png`：通用图标（256×256）

阶段 0 使用 `mac.identity: null` 产出未签名 dmg/zip；签名与公证在阶段 6 接入。

若 Electron 二进制无法联网下载，可复用本机缓存：

```bash
pnpm exec electron-builder --mac dmg zip -c.electronDist=node_modules/electron/dist
```
