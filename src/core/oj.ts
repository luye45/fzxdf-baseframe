import { create } from 'zustand'
import type { OjTabsState } from '../shared/types'

interface OjState {
  state: OjTabsState
  apply: (state: OjTabsState) => void
}

const EMPTY: OjTabsState = { tabs: [], activeId: null, navigation: null }

export const useOj = create<OjState>((set) => ({
  state: EMPTY,
  apply: (state) => set({ state }),
}))
