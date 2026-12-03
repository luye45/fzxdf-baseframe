import { describe, expect, it } from 'vitest'
import { guard } from '../src/main/core/ipc'

describe('ipc guard', () => {
  it('forwards only the payload, dropping the electron event', async () => {
    const wrapped = guard((input: { value: number }) => input.value + 1)
    const fakeEvent = { senderFrame: null }
    const result = await wrapped(fakeEvent as never, { value: 41 })
    expect(result).toEqual({ ok: true, data: 42 })
  })

  it('turns thrown errors into ok:false', async () => {
    const wrapped = guard(() => {
      throw new Error('boom')
    })
    const result = await wrapped({} as never)
    expect(result).toEqual({ ok: false, error: 'boom' })
  })
})
