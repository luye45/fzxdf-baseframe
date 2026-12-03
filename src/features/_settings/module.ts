import { Settings } from 'lucide-react'
import type { FeatureModule } from '../../core/contract'
import { SettingsPage } from './SettingsPage'

export const settingsModule: FeatureModule = {
  id: 'settings',
  name: '设置',
  description: '外观、凭证健康与模块配置。',
  icon: Settings,
  order: 999,
  routes: [{ path: '/settings', title: '设置', element: SettingsPage }],
  nav: [{ path: '/settings', label: '通用设置' }],
}
