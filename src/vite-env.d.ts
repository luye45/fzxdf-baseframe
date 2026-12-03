/// <reference types="vite/client" />

import type { FzxdfBridge } from './preload'

declare global {
  interface Window {
    fzxdf?: FzxdfBridge
  }
}

export {}
