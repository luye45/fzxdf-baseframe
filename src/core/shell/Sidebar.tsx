import { ChevronRight } from 'lucide-react'
import { isModuleLocked, useShell } from '../store'

export function Sidebar() {
  const modules = useShell((state) => state.modules)
  const activeModuleId = useShell((state) => state.activeModuleId)
  const activePath = useShell((state) => state.activePath)
  const collapsed = useShell((state) => state.sidebarCollapsed)
  const navigate = useShell((state) => state.navigate)
  const credentialHealth = useShell((state) => state.credentialHealth)

  if (collapsed) return null

  return (
    <aside className="flex w-[220px] shrink-0 flex-col border-r border-border bg-sidebar">
      <nav className="flex-1 overflow-y-auto px-2 py-3">
        <div className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground/70">
          工作区
        </div>
        <ul className="space-y-0.5">
          {modules.map((module) => {
            const Icon = module.icon
            const isActive = module.id === activeModuleId
            const locked = isModuleLocked(module, credentialHealth)
            return (
              <li key={module.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (!locked) navigate(module.routes[0]?.path ?? '/')
                  }}
                  disabled={locked}
                  title={locked ? '凭证不可用，模块已置灰' : module.description}
                  className={`group flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] transition ${
                    locked
                      ? 'cursor-not-allowed text-muted-foreground/40'
                      : isActive
                      ? 'bg-primary/10 font-medium text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <Icon size={16} className="shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{module.name}</span>
                  {locked ? (
                    <span className="rounded bg-muted px-1 text-[10px]">不可用</span>
                  ) : null}
                  {module.nav.length > 1 && isActive ? (
                    <ChevronRight size={13} className="opacity-60" />
                  ) : null}
                </button>
                {isActive && module.nav.length > 1 ? (
                  <ul className="mb-1 ml-4 mt-0.5 space-y-0.5 border-l border-border pl-2">
                    {module.nav.map((item) => (
                      <li key={item.path}>
                        <button
                          type="button"
                          onClick={() => navigate(item.path)}
                          className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs transition ${
                            item.path === activePath
                              ? 'bg-card font-medium text-foreground shadow-sm'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          <span className="truncate">{item.label}</span>
                          {item.badge ? (
                            <span className="ml-auto rounded bg-muted px-1 text-[10px]">
                              {item.badge}
                            </span>
                          ) : null}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            )
          })}
        </ul>
      </nav>
      <div className="border-t border-border p-3 text-[11px] text-muted-foreground">
        <div className="font-medium text-foreground/80">本地优先</div>
        <div className="mt-0.5">数据仅存本机 SQLite</div>
      </div>
    </aside>
  )
}
