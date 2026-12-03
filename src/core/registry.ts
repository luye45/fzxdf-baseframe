import type { FeatureModule } from './contract'
import { exampleModule } from '../features/_example/module'
import { ojModule } from '../features/oj/module'
import { settingsModule } from '../features/_settings/module'

export const modules: FeatureModule[] = [exampleModule, ojModule, settingsModule]

export function getModule(id: string): FeatureModule | undefined {
  return modules.find((item) => item.id === id)
}

export function getRoute(path: string) {
  for (const module of modules) {
    const route = module.routes.find((item) => item.path === path)
    if (route) return { module, route }
  }
  return undefined
}

export function allCommands() {
  return modules.flatMap((module) =>
    (module.commands ?? []).map((command) => ({
      ...command,
      module: module.name,
      moduleId: module.id,
    })),
  )
}

export function credentialSpecs() {
  return modules.flatMap((module) => module.credentials ?? [])
}

export function requiredCredentialSources() {
  return new Set(modules.flatMap((module) => module.requiresCredentials ?? []))
}
