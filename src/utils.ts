import path from 'node:path'
import type { CheckEnvOptions } from './types.js'
import { EnvyUpError } from './types.js'

export function resolveAtAlias(p: string): string {
  if (!p.startsWith('@')) return p
  return path.resolve(process.cwd(), p.slice(1))
}

export function isInvokedAsCli(entry: string | undefined): boolean {
  if (!entry) return false
  // When installed, bin points at dist/index.js (same module).
  return (
    entry.endsWith('/envyup') ||
    entry.endsWith('/envyup.js') ||
    entry.endsWith('/index.js')
  )
}

export type LoadedConfig = {
  schema: Record<string, unknown>
  options?: CheckEnvOptions
}

export async function loadConfig(specifier: string): Promise<LoadedConfig> {
  const resolved = resolveAtAlias(specifier)
  const abs = path.isAbsolute(resolved)
    ? resolved
    : path.resolve(process.cwd(), resolved)

  const { default: jiti } = await import('jiti')
  const j = jiti(process.cwd(), { interopDefault: true, esmResolve: true })

  const mod = j(abs)
  const cfg = (mod?.default ?? mod) as LoadedConfig

  if (!cfg || typeof cfg !== 'object')
    throw new EnvyUpError(`Invalid config: ${specifier}`)
  if (!cfg.schema || typeof cfg.schema !== 'object')
    throw new EnvyUpError(
      `Config must default-export { schema, options }: ${specifier}`
    )

  return cfg
}
