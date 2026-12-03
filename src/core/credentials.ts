export type CredentialKind = 'jwt' | 'cookie' | 'token' | 'password' | 'e2mf'

export interface CredentialSpec {
  id: string
  label: string
  kind: CredentialKind
  source: string
  description?: string
  required?: boolean
}

export function credentialKey(spec: Pick<CredentialSpec, 'source' | 'id'>): string {
  return `${spec.source}:${spec.id}`
}
