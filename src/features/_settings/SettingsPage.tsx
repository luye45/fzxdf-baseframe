import { useCallback, useEffect, useState } from 'react'
import { Database, KeyRound, Moon, Sun, SunMoon } from 'lucide-react'
import { invoke } from '../../core/ipc-bus'
import { credentialSpecs, modules, requiredCredentialSources } from '../../core/registry'
import { useShell } from '../../core/store'
import { Badge, Button, Card, EmptyState, Input, PageHeader, cn } from '../../core/ui'
import type { CredentialSpec } from '../../core/credentials'
import type { CredentialStatus, DatabaseInfo, ThemeMode } from '../../shared/types'

const THEMES: Array<{ id: ThemeMode; label: string; icon: typeof Sun }> = [
  { id: 'system', label: '跟随系统', icon: SunMoon },
  { id: 'light', label: '浅色', icon: Sun },
  { id: 'dark', label: '深色', icon: Moon },
]

const STATUS_TONE: Record<CredentialStatus['status'], 'success' | 'warning' | 'danger' | 'neutral'> = {
  valid: 'success',
  expiring: 'warning',
  expired: 'danger',
  error: 'danger',
  missing: 'neutral',
}

const STATUS_LABEL: Record<CredentialStatus['status'], string> = {
  valid: '有效',
  expiring: '即将过期',
  expired: '已过期',
  error: '校验失败',
  missing: '未保存',
}

export function SettingsPage() {
  const theme = useShell((state) => state.theme)
  const setTheme = useShell((state) => state.setTheme)
  const refreshCredentialHealth = useShell((state) => state.refreshCredentialHealth)
  const [credentials, setCredentials] = useState<CredentialStatus[]>([])
  const [database, setDatabase] = useState<DatabaseInfo | null>(null)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const [list, info] = await Promise.all([
        invoke<CredentialStatus[]>('core:credentials-list'),
        invoke<DatabaseInfo>('core:database-info'),
      ])
      setCredentials(Array.isArray(list) ? list : [])
      setDatabase(info ?? null)
    } catch {
      setCredentials([])
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const saveCredential = async (spec: CredentialSpec) => {
    const key = `${spec.source}:${spec.id}`
    const value = (drafts[key] ?? '').trim()
    if (!value) return
    setSaving(key)
    setError(null)
    try {
      await invoke('core:credentials-save', {
        id: spec.id,
        type: spec.kind,
        source: spec.source,
        value,
      })
      setDrafts((current) => ({ ...current, [key]: '' }))
      await load()
      await refreshCredentialHealth(requiredCredentialSources())
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setSaving(null)
    }
  }

  const removeCredential = async (spec: CredentialSpec) => {
    const key = `${spec.source}:${spec.id}`
    setSaving(key)
    setError(null)
    try {
      await invoke('core:credentials-remove', { id: spec.id, source: spec.source })
      await load()
      await refreshCredentialHealth(requiredCredentialSources())
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setSaving(null)
    }
  }

  const sections = modules.filter((module) => module.settings)
  const specs = credentialSpecs()

  return (
    <div>
      <PageHeader title="设置" description="外观、凭证健康与各模块自有配置。" />

      <Card className="p-5">
        <div className="text-sm font-semibold">外观</div>
        <div className="mt-3 flex gap-2">
          {THEMES.map(({ id, label, icon: Icon }) => (
            <Button
              key={id}
              variant={theme === id ? 'primary' : 'secondary'}
              onClick={() => {
                setTheme(id)
                void invoke('core:theme-set', { mode: id }).catch(() => undefined)
              }}
            >
              <Icon size={14} />
              {label}
            </Button>
          ))}
        </div>
      </Card>

      <Card className="mt-4 p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <KeyRound size={15} className="text-primary" />
            凭证管理
          </div>
          <Badge tone={credentials.length === 0 ? 'neutral' : 'info'}>
            已保存 {credentials.length} 条
          </Badge>
        </div>
        <div className="mt-3">
          {specs.length === 0 ? (
            <EmptyState
              title="暂无凭证声明"
              description="模块在 FeatureModule.credentials 中声明凭证后，可在此录入与查看健康状态。"
            />
          ) : (
            <ul className="space-y-3">
              {specs.map((spec) => {
                const key = `${spec.source}:${spec.id}`
                const saved = credentials.find(
                  (item) => item.source === spec.source && item.id === spec.id,
                )
                return (
                  <li key={key} className="rounded-md border border-border p-3">
                    <div className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="truncate">{spec.label}</span>
                          {spec.required ? (
                            <span className="text-[10px] text-muted-foreground">必需</span>
                          ) : null}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {spec.source}:{spec.id} · {spec.kind}
                        </div>
                      </div>
                      <Badge tone={saved ? STATUS_TONE[saved.status] : 'neutral'}>
                        {saved ? STATUS_LABEL[saved.status] : STATUS_LABEL.missing}
                      </Badge>
                    </div>
                    {spec.description ? (
                      <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">
                        {spec.description}
                      </p>
                    ) : null}
                    <div className="mt-2 flex items-center gap-2">
                      <Input
                        type="password"
                        value={drafts[key] ?? ''}
                        onChange={(event) =>
                          setDrafts((current) => ({ ...current, [key]: event.target.value }))
                        }
                        placeholder={saved ? '输入新值以覆盖' : '粘贴凭证内容'}
                        className="h-8 text-xs"
                      />
                      <Button
                        size="sm"
                        variant="primary"
                        disabled={saving === key || !(drafts[key] ?? '').trim()}
                        onClick={() => void saveCredential(spec)}
                      >
                        保存
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={saving === key || !saved}
                        onClick={() => void removeCredential(spec)}
                      >
                        清除
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          {specs.length > 0 ? (
            <p className="mt-3 text-[11px] leading-4 text-muted-foreground">
              凭证只经系统 safeStorage 加密存储，SQLite 不落明文；依赖缺失、过期或校验失败凭证的模块会在侧栏置灰。
            </p>
          ) : null}
          {error ? (
            <p className="mt-2 text-[11px] leading-4 text-destructive">{error}</p>
          ) : null}
        </div>
      </Card>

      <Card className="mt-4 p-5">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Database size={15} className="text-primary" />
          本地数据库
        </div>
        <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">状态</dt>
            <dd className={cn('mt-0.5', database?.ready ? 'text-emerald-600' : 'text-amber-600')}>
              {database?.ready ? '已连接' : '未连接'}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Schema 版本</dt>
            <dd className="mt-0.5">{database?.version ?? '—'}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-muted-foreground">路径</dt>
            <dd className="mt-0.5 break-all font-mono text-[11px]">{database?.path || '—'}</dd>
          </div>
        </dl>
      </Card>

      {sections.map((module) => {
        const Section = module.settings!.component
        return (
          <div key={module.id} className="mt-4">
            <Section />
          </div>
        )
      })}
    </div>
  )
}
