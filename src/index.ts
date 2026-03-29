import * as yup from 'yup'
import dotenv from 'dotenv'
import { readFile } from 'node:fs/promises'

import type {
  CheckEnvOptions,
  EnvSchemaShape,
  LoadEnvOptions,
  LoadedEnv
} from './types.js'
import { EnvyUpError } from './types.js'

export type {
  CheckEnvOptions,
  EnvSchemaShape,
  LoadEnvOptions,
  LoadedEnv
} from './types.js'
export { EnvyUpError } from './types.js'

export async function loadEnv({
  dotenvPath,
  expand = true
}: LoadEnvOptions = {}): Promise<LoadedEnv> {
  const base: LoadedEnv = {}

  for (const [k, v] of Object.entries(process.env)) {
    if (typeof v === 'string') base[k] = v
  }

  if (!dotenvPath) return expand ? expandEnv(base) : base

  const raw = await readFile(dotenvPath, 'utf8')
  const parsed = dotenv.parse(raw)
  const merged: LoadedEnv = { ...base, ...parsed }

  return expand ? expandEnv(merged) : merged
}

export function expandEnv(env: LoadedEnv): LoadedEnv {
  const out: LoadedEnv = { ...env }
  const resolving = new Set<string>()

  const resolveKey = (key: string): string => {
    if (!Object.prototype.hasOwnProperty.call(out, key)) {
      const fromProcess = process.env[key]
      if (typeof fromProcess === 'string') return fromProcess
      throw new EnvyUpError(`Variable ${key} not found`)
    }

    if (resolving.has(key)) {
      throw new EnvyUpError(
        `Circular reference detected while expanding ${key}`
      )
    }

    resolving.add(key)
    const raw = out[key]
    const resolved = raw.replace(/\$\{([^}]+)\}/g, (_m, inner: string) =>
      resolveKey(inner.trim())
    )
    out[key] = resolved
    resolving.delete(key)
    return resolved
  }

  for (const key of Object.keys(out)) resolveKey(key)
  return out
}

export async function checkEnv(
  shape: EnvSchemaShape,
  options: CheckEnvOptions = {}
): Promise<LoadedEnv> {
  const loaded = await loadEnv(options)
  const schema = yup.object(shape).noUnknown(options.noUnknown ?? false)
  const validated = await schema.validate(loaded, {
    abortEarly: false,
    stripUnknown: false
  })
  return validated as LoadedEnv
}
