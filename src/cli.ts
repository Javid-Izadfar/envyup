#!/usr/bin/env node
import { consola } from 'consola'
import type { CheckEnvOptions } from './types.js'
import { EnvyUpError } from './types.js'
import { checkEnv } from './index.js'
import { isInvokedAsCli, loadConfig } from './utils.js'
import { ValidationError as YupValidationError } from 'yup'
import { existsSync } from 'node:fs'

let lastDotenvPath: string | undefined

function defaultDotenvPathFromNodeEnv(): string {
  const env = process.env.NODE_ENV

  if (env === 'test') return '.env.test'
  if (env === 'production') return '.env'

  // development / undefined / anything else
  if (existsSync('.env.local')) return '.env.local'
  return '.env'
}

type CliArgs = {
  config: string
  dotenvPath?: string
}

function parseCliArgs(argv: string[]): CliArgs {
  const args: CliArgs = { config: 'envyup.config.ts' }

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]

    if (a === '--config') {
      const v = argv[i + 1]
      if (!v) throw new EnvyUpError('--config requires a value')
      args.config = v
      i++
      continue
    }

    if (a === '--dotenv' || a === '--dotenvPath') {
      const v = argv[i + 1]
      if (!v) throw new EnvyUpError(`${a} requires a value`)
      args.dotenvPath = v
      i++
      continue
    }

    if (a === '--help' || a === '-h') {
      // eslint-disable-next-line no-console
      console.log(`envyup

Usage:
  envyup [--config <path>] [--dotenv <path>]

Defaults:
  --config envyup.config.ts
`)
      process.exit(0)
    }

    throw new EnvyUpError(`Unknown argument: ${a}`)
  }

  return args
}

export async function runCli(argv = process.argv.slice(2)) {
  const { config, dotenvPath } = parseCliArgs(argv)
  const cfg = await loadConfig(config)

  const resolvedDotenvPath = dotenvPath ?? defaultDotenvPathFromNodeEnv()
  lastDotenvPath = resolvedDotenvPath
  const options: CheckEnvOptions = {
    ...(cfg.options ?? {}),
    dotenvPath: resolvedDotenvPath
  }

  await checkEnv(cfg.schema as any, options)
  consola.success(
    `All Environment Variables at ${resolvedDotenvPath} are valid`
  )
}

if (isInvokedAsCli(process.argv[1])) {
  runCli().catch(err => {
    if (err instanceof YupValidationError) {
      if (!lastDotenvPath) {
        consola.error('Could find the Env File')
      } else {
        consola.error(
          `Some Environment Variables at ${lastDotenvPath} are invalid:`
        )
        err.errors.forEach(error => {
          consola.log(error)
        })
      }
    } else {
      consola.error(err instanceof Error ? err.message : err)
    }
    process.exit(1)
  })
}
