import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'

const root = path.resolve(import.meta.dirname, '..')
const positional = process.argv.slice(2).filter((arg) => !arg.startsWith('--'))
const id = positional[0]
const name = positional[1]
const dryRun = process.argv.includes('--dry-run')
const remove = process.argv.includes('--remove')

if (!id || !name) {
  console.error('用法: pnpm tsx scripts/create-feature.ts <id> <名称> [--dry-run] [--remove]')
  process.exit(1)
}

if (!/^[a-z][a-z0-9-]*$/.test(id)) {
  console.error(`模块 id 必须为 kebab-case（小写字母/数字/连字符），收到: ${id}`)
  process.exit(1)
}

const featureDir = path.join(root, 'src/features', id)
const mainDir = path.join(root, 'src/main/features', id)
if (!remove && (existsSync(featureDir) || existsSync(mainDir))) {
  console.error(`模块 ${id} 已存在: ${featureDir}`)
  process.exit(1)
}

const pascal = id
  .split('-')
  .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
  .join('')
const camel = id.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())

const files: Record<string, string> = {
  [path.join(featureDir, 'module.ts')]: `import { Boxes } from 'lucide-react'
import type { FeatureModule } from '../../core/contract'
import { ${pascal}Page } from './${pascal}Page'

export const ${camel}Module: FeatureModule = {
  id: '${id}',
  name: '${name}',
  description: '${name}功能模块',
  icon: Boxes,
  order: 100,
  routes: [{ path: '/${id}', title: '${name}', element: ${pascal}Page }],
  nav: [{ path: '/${id}', label: '${name}' }],
}
`,
  [path.join(featureDir, `${pascal}Page.tsx`)]: `import { Card, PageHeader } from '../../core/ui'

export function ${pascal}Page() {
  return (
    <div>
      <PageHeader title="${name}" description="${name}功能模块骨架，替换为真实业务界面。" />
      <Card className="p-5 text-sm text-muted-foreground">在这里实现 ${name}。</Card>
    </div>
  )
}
`,
  [path.join(mainDir, 'handlers.ts')]: `import type { MainFeatureContext, MainFeatureModule } from '../../core/context'

export const ${pascal}MainModule: MainFeatureModule = {
  id: '${id}',
  register(ctx: MainFeatureContext): void {
    ctx.log('${id} feature registered')
  },
}
`,
}

const rendererRegistry = path.join(root, 'src/core/registry.ts')
const mainRegistry = path.join(root, 'src/main/registry.ts')

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function addToRegistry(source: string, importLine: string, entry: string): string {
  const withImport = source.includes(importLine)
    ? source
    : source.replace(/(\n(?:import[^\n]*\n)+)/, (match) => `${match}${importLine}\n`)
  return withImport.replace(
    /(export const \w+: \w+\[\] = \[)([^\]]*)\]/,
    (_, head: string, body: string) => {
      const items = body
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
      if (!items.includes(entry)) items.push(entry)
      return `${head}${items.join(', ')}]`
    },
  )
}

function removeFromRegistry(source: string, modulePath: string, entry: string): string {
  return source
    .replace(
      new RegExp(`^import \\{ [^}]+ \\} from '${escapeRegExp(modulePath)}'\\n`, 'm'),
      '',
    )
    .replace(
      /(export const \w+: \w+\[\] = \[)([^\]]*)\]/,
      (_, head: string, body: string) => {
        const items = body
          .split(',')
          .map((item) => item.trim())
          .filter((item) => item && item !== entry)
        return `${head}${items.join(', ')}]`
      },
    )
}

if (remove) {
  console.log(`${dryRun ? '[dry-run] ' : ''}remove ${path.relative(root, featureDir)}`)
  console.log(`${dryRun ? '[dry-run] ' : ''}remove ${path.relative(root, mainDir)}`)
  if (!dryRun) {
    rmSync(featureDir, { recursive: true, force: true })
    rmSync(mainDir, { recursive: true, force: true })
    writeFileSync(
      rendererRegistry,
      removeFromRegistry(
        readFileSync(rendererRegistry, 'utf8'),
        `../features/${id}/module`,
        `${camel}Module`,
      ),
      'utf8',
    )
    writeFileSync(
      mainRegistry,
      removeFromRegistry(
        readFileSync(mainRegistry, 'utf8'),
        `./features/${id}/handlers`,
        `${pascal}MainModule`,
      ),
      'utf8',
    )
  }
  process.exit(0)
}

for (const [file, content] of Object.entries(files)) {
  console.log(`${dryRun ? '[dry-run] ' : ''}write ${path.relative(root, file)}`)
  if (dryRun) continue
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, content, 'utf8')
}

if (!dryRun) {
  writeFileSync(
    rendererRegistry,
    addToRegistry(
      readFileSync(rendererRegistry, 'utf8'),
      `import { ${camel}Module } from '../features/${id}/module'`,
      `${camel}Module`,
    ),
    'utf8',
  )
  console.log(`update ${path.relative(root, rendererRegistry)}`)

  writeFileSync(
    mainRegistry,
    addToRegistry(
      readFileSync(mainRegistry, 'utf8'),
      `import { ${pascal}MainModule } from './features/${id}/handlers'`,
      `${pascal}MainModule`,
    ),
    'utf8',
  )
  console.log(`update ${path.relative(root, mainRegistry)}`)
}

console.log(`\n下一步: 补全 ${pascal}Page、注册 IPC（如有），然后运行 pnpm typecheck`)
