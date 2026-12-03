import { Card } from '../../core/ui'

export function ExampleSettings() {
  return (
    <Card className="p-5">
      <div className="text-sm font-semibold">示例模块设置</div>
      <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
        模块可以在 <code className="rounded bg-muted px-1">FeatureModule.settings</code> 中挂载自己的设置面板，
        由外壳统一渲染入口，无需修改内核。
      </p>
    </Card>
  )
}
