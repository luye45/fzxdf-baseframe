import type { MainFeatureContext, MainFeatureModule } from '../../core/context'

export const exampleMainModule: MainFeatureModule = {
  id: 'example',
  register(ctx: MainFeatureContext): void {
    ctx.ipc.handle('example:ping', () => ({ ok: true, data: 'pong' }))
    ctx.log('example feature registered')
  },
}
