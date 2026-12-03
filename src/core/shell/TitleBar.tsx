import { Command, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useShell } from '../store'
import { Badge } from '../ui'

export function TitleBar() {
  const collapsed = useShell((state) => state.sidebarCollapsed)
  const toggleSidebar = useShell((state) => state.toggleSidebar)
  const setCommandOpen = useShell((state) => state.setCommandOpen)
  const healthy = useShell((state) => state.credentialsHealthy)

  return (
    <header className="flex h-[38px] shrink-0 items-center gap-2 border-b border-border bg-card/80 px-3 pl-[76px] backdrop-blur">
      <button
        type="button"
        onClick={toggleSidebar}
        className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        title={collapsed ? '展开侧栏' : '折叠侧栏'}
      >
        {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
      </button>
      <div className="flex items-center gap-2">
        <span className="grid h-5 w-5 place-items-center rounded bg-primary text-[10px] font-bold text-primary-foreground">
          F
        </span>
        <span className="text-[13px] font-semibold tracking-tight">教师工作台</span>
        <span className="text-[11px] text-muted-foreground">Baseframe</span>
      </div>
      <div className="flex-1" />
      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        className="flex h-7 items-center gap-2 rounded-md border border-border bg-background/60 px-2.5 text-[11px] text-muted-foreground hover:bg-muted"
      >
        <Command size={12} />
        <span>命令</span>
        <kbd className="rounded border border-border bg-muted px-1 font-sans text-[10px]">⌘K</kbd>
      </button>
      <Badge tone={healthy ? 'success' : 'danger'} className="gap-1.5">
        <span
          className={`h-1.5 w-1.5 rounded-full ${healthy ? 'bg-emerald-500' : 'bg-red-500'}`}
        />
        {healthy ? '凭证正常' : '凭证异常'}
      </Badge>
    </header>
  )
}
