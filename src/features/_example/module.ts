import { LayoutDashboard } from 'lucide-react'
import type { FeatureModule } from '../../core/contract'
import { ExamplePage } from './ExamplePage'
import { ExampleSettings } from './ExampleSettings'

export const exampleModule: FeatureModule = {
  id: 'example',
  name: '示例模块',
  description: '微内核功能模块模板：路由、侧栏、命令、设置与凭证声明。',
  icon: LayoutDashboard,
  order: 0,
  requiresCredentials: [],
  routes: [{ path: '/example', title: '示例模块', element: ExamplePage }],
  nav: [{ path: '/example', label: '模块总览' }],
  commands: [
    {
      id: 'example:open',
      title: '打开示例模块',
      subtitle: '功能模块',
      keywords: ['example', '示例'],
      run: () => {
        window.location.hash = '#/example'
      },
    },
  ],
  settings: {
    id: 'example',
    title: '示例模块设置',
    description: '在设置页展示模块自有配置区。',
    component: ExampleSettings,
  },
  credentials: [
    {
      id: 'demo-token',
      label: '示例 JWT',
      kind: 'jwt',
      source: 'example',
      description: '仅用于演示 safeStorage 加密存储，不接真实服务。',
    },
  ],
}
