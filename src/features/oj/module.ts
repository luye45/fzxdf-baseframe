import { Terminal } from 'lucide-react'
import type { FeatureModule } from '../../core/contract'
import { OjPage } from './OjPage'

export const ojModule: FeatureModule = {
  id: 'oj',
  name: 'OJ',
  description: '内嵌 code.xdf.cn/oj 网页容器，独立会话、多标签。',
  icon: Terminal,
  order: 10,
  requiresCredentials: [],
  routes: [{ path: '/oj', title: 'OJ 工作区', element: OjPage, fullBleed: true }],
  nav: [{ path: '/oj', label: 'OJ 工作区' }],
}
