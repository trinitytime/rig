import fs from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { REPO_ROOT } from './paths.ts'
import { pluginIdSchema } from './plugin/manifest.ts'

/** 설정 파일. port의 범위 검사는 resolvePort가 한다. plugins는 설치 목록이 처음 만들어질 때만 쓰인다. */
const configSchema = z.object({
  port: z.number().optional(),
  plugins: z.record(pluginIdSchema, z.boolean()).optional(),
})
export type Config = z.infer<typeof configSchema>

/** .rig 폴더가 있는 폴더(작업 공간 루트)의 rig.config.json을 읽는다. 파일이 없으면 빈 설정이고, 내용이 잘못되면 던진다. */
export function readConfig(root = REPO_ROOT): Config {
  const file = path.join(root, 'rig.config.json')
  if (!fs.existsSync(file)) return {}
  try {
    return configSchema.parse(JSON.parse(fs.readFileSync(file, 'utf8')))
  } catch (e) {
    throw new Error(`invalid ${file}: ${e instanceof Error ? e.message : e}`)
  }
}
