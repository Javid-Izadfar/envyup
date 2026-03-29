import type * as yup from 'yup'

export type EnvSchemaShape = Record<string, yup.AnySchema>

export type LoadedEnv = Record<string, string>

export class EnvyUpError extends Error {
  override name = 'EnvyUpError'
}

export interface LoadEnvOptions {
  /**
   * Optional path to an env file (e.g. ".env", ".env.local").
   * When provided, values from the file override `process.env`.
   */
  dotenvPath?: string
  /**
   * If true, expand ${VAR} references inside loaded values.
   * Default: true
   */
  expand?: boolean
}

export interface CheckEnvOptions extends LoadEnvOptions {
  /**
   * When true, yup validates unknown keys as well.
   * Default: false
   */
  noUnknown?: boolean
}

