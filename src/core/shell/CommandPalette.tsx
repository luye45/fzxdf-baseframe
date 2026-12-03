import { useEffect, useMemo, useRef, useState } from 'react'
import { CornerDownLeft, Search } from 'lucide-react'
import { allCommands } from '../registry'
import { isModuleLocked, useShell } from '../store'
import { cn } from '../ui'

interface PaletteItem {
  id: string
  title: string
  subtitle?: string
  keywords?: string[]
  run: () => void | Promise<void>
}

export function CommandPalette() {
  const open = useShell((state) => state.commandOpen)
  const setOpen = useShell((state) => state.setCommandOpen)
  const navigate = useShell((state) => state.navigate)
  const modules = useShell((state) => state.modules)
  const credentialHealth = useShell((state) => state.credentialHealth)
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const items = useMemo<PaletteItem[]>(() => {
    const nav = modules.flatMap((module) => {
      if (isModuleLocked(module, credentialHealth)) return []
      return module.routes.map((route) => ({
        id: `nav:${route.path}`,
        title: route.title,
        subtitle: module.name,
        keywords: [module.name, route.title],
        run: () => navigate(route.path),
      }))
    })
    const commands = allCommands().filter((command) => {
      const module = modules.find((item) => item.id === command.moduleId)
      return !module || !isModuleLocked(module, credentialHealth)
    })
    const all: PaletteItem[] = [...nav, ...commands]
    const keyword = query.trim().toLowerCase()
    if (!keyword) return all
    return all.filter((item) =>
      [item.title, item.subtitle, ...(item.keywords ?? [])]
        .filter(Boolean)
        .some((text) => String(text).toLowerCase().includes(keyword)),
    )
  }, [modules, credentialHealth, query, navigate])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setCursor(0)
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30)
    return () => window.clearTimeout(timer)
  }, [open])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen(!useShell.getState().commandOpen)
      } else if (event.key === 'Escape' && useShell.getState().commandOpen) {
        setOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setOpen])

  if (!open) return null

  const run = async (index: number) => {
    const item = items[index]
    if (!item) return
    setOpen(false)
    await item.run()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/25 px-4 pt-[16vh] backdrop-blur-[2px]"
      onMouseDown={() => setOpen(false)}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-xl border border-border bg-popover shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Search size={15} className="text-muted-foreground" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setCursor(0)
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                setCursor((value) => Math.min(value + 1, items.length - 1))
              } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                setCursor((value) => Math.max(value - 1, 0))
              } else if (event.key === 'Enter') {
                event.preventDefault()
                void run(cursor)
              }
            }}
            placeholder="搜索页面或命令…"
            className="h-11 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
            ESC
          </kbd>
        </div>
        <ul className="max-h-72 overflow-y-auto p-1.5">
          {items.length === 0 ? (
            <li className="px-3 py-6 text-center text-xs text-muted-foreground">没有匹配项</li>
          ) : (
            items.map((item, index) => (
              <li key={item.id}>
                <button
                  type="button"
                  onMouseEnter={() => setCursor(index)}
                  onClick={() => void run(index)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left',
                    index === cursor ? 'bg-primary/10 text-primary' : 'text-foreground',
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium">{item.title}</div>
                    {item.subtitle ? (
                      <div className="truncate text-[11px] text-muted-foreground">
                        {item.subtitle}
                      </div>
                    ) : null}
                  </div>
                  {index === cursor ? <CornerDownLeft size={13} className="opacity-60" /> : null}
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  )
}
