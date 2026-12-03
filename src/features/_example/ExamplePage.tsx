import { CheckCircle2, Database, KeyRound, Layers } from 'lucide-react'
import { Card, PageHeader, StatCard } from '../../core/ui'

const modules = [
  '契约：FeatureModule 统一描述路由、侧栏、命令、设置与凭证。',
  '装配：静态 registry 注册模块，feature 之间零依赖。',
  '内核：IPC bridge、safeStorage 凭证仓库、SQLite 迁移与日志脱敏。',
  '打包：electron-vite + electron-builder 输出 macOS dmg / zip。',
]

export function ExamplePage() {
  return (
    <div>
      <PageHeader
        title="示例模块"
        description="这个模块演示如何向工作台添加一个自包含功能；复制它即可开始新模块。"
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="架构" value="微内核" hint="编译期静态装配" icon={<Layers size={18} />} />
        <StatCard label="凭证" value="safeStorage" hint="SQLite 不存明文" icon={<KeyRound size={18} />} />
        <StatCard label="存储" value="SQLite" hint="WAL + 迁移" icon={<Database size={18} />} />
      </div>
      <Card className="mt-4 p-5">
        <div className="text-sm font-semibold">阶段 0 已完成的内核能力</div>
        <ul className="mt-3 space-y-2.5">
          {modules.map((item) => (
            <li key={item} className="flex gap-2.5 text-sm text-muted-foreground">
              <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-500" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
