import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { z } from 'zod'
import type { Config } from '../config.ts'
import { discoverPlugins } from './discovery.ts'
import { addFromArchive } from './install.ts'
import { pluginIdSchema } from './manifest.ts'
import { loadInstalled } from './registry.ts'

const REGISTRY_URL = 'https://raw.githubusercontent.com/trinitytime/rig-registry/main/community-plugins.json'
const JSON_TIMEOUT_MS = 30_000
const DOWNLOAD_TIMEOUT_MS = 120_000

const httpsUrl = z.url({ protocol: /^https$/ })
/** community-plugins.json의 한 항목 (npm과 manifest 중 하나). 모르는 필드는 버린다. */
const registrySchema = z.array(
  z.object({
    id: pluginIdSchema,
    npm: z.string().optional(),
    manifest: httpsUrl.optional(),
    author: z.string().optional(),
    description: z.string().optional(),
  }),
)
/** npm 레지스트리의 최신 버전 응답에서 쓰는 부분. */
const npmSchema = z.object({ dist: z.object({ tarball: httpsUrl, integrity: z.string().startsWith('sha512-') }) })
/** 플러그인 작성자가 올리는 manifest.json. */
const manifestSchema = z.object({ id: pluginIdSchema, archive: httpsUrl, sha256: z.string().regex(/^[0-9a-f]{64}$/i) })

export type RegistryEntry = z.infer<typeof registrySchema>[number]
type Entry = RegistryEntry
/** 내려받을 압축 파일과 그 해시. */
type Source = { url: string; algorithm: 'sha512' | 'sha256'; encoding: 'base64' | 'hex'; digest: string }

const message = (e: unknown) => (e instanceof Error ? e.message : String(e))

async function fetchOk(url: string, timeout: number) {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeout) })
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
  return res
}

const fetchJson = async (url: string) => (await fetchOk(url, JSON_TIMEOUT_MS)).json()

async function resolveSource(entry: Entry): Promise<Source> {
  if (entry.npm) {
    const { dist } = npmSchema.parse(
      await fetchJson(`https://registry.npmjs.org/${encodeURIComponent(entry.npm)}/latest`),
    )
    return {
      url: dist.tarball,
      algorithm: 'sha512',
      encoding: 'base64',
      digest: dist.integrity.slice('sha512-'.length),
    }
  }
  if (entry.manifest) {
    const m = manifestSchema.parse(await fetchJson(entry.manifest))
    if (m.id !== entry.id) throw new Error(`manifest id "${m.id}" does not match "${entry.id}"`)
    return { url: m.archive, algorithm: 'sha256', encoding: 'hex', digest: m.sha256.toLowerCase() }
  }
  throw new Error('registry entry has neither "npm" nor "manifest"')
}

/** 압축 파일을 내려받아 해시를 확인하고 설치한다. */
// shortcut: 압축 파일을 메모리에 모두 올린다, 큰 플러그인이 생기면 파일로 흘리며 해시를 계산한다.
async function installFrom(config: Config, source: Source, enabled: boolean) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rig-download-'))
  try {
    const data = Buffer.from(await (await fetchOk(source.url, DOWNLOAD_TIMEOUT_MS)).arrayBuffer())
    if (createHash(source.algorithm).update(data).digest(source.encoding) !== source.digest)
      throw new Error('checksum mismatch')
    const file = path.join(dir, `archive${path.extname(new URL(source.url).pathname)}`) // 확장자로 zip과 tar를 구분한다
    fs.writeFileSync(file, data)
    await addFromArchive(config, file, enabled)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

/** 플러그인 목록(rig-registry)을 가져온다. */
export const fetchRegistry = async () => registrySchema.parse(await fetchJson(REGISTRY_URL))

/** 목록의 한 항목을 내려받아 설치한다. */
export const installFromRegistry = async (config: Config, entry: RegistryEntry, enabled: boolean) =>
  installFrom(config, await resolveSource(entry), enabled)

/**
 * 설정 파일의 plugins에 적힌 플러그인 중 설치되지 않은 것을 플러그인 목록(rig-registry)에서 찾아 내려받아 설치한다.
 * 값이 true면 켠 상태로 설치한다. 한 플러그인이 실패해도 나머지는 계속하고, 실패는 로그로만 남긴다.
 */
export async function installDefaults(config: Config) {
  const installed = loadInstalled(config)
  const custom = installed.flatMap((i) => (i.source === 'custom' ? [i.path] : []))
  const have = new Set([...installed.map((i) => i.id), ...discoverPlugins(custom).plugins.map((p) => p.manifest.id)])
  const missing = Object.entries(config.plugins ?? {}).filter(([id]) => !have.has(id))
  if (!missing.length) return // 모두 설치되어 있으면 네트워크를 쓰지 않는다

  let registry: z.infer<typeof registrySchema>
  try {
    registry = await fetchRegistry()
  } catch (e) {
    console.warn(`[rig] cannot read the plugin registry: ${message(e)}`)
    return
  }
  for (const [id, enabled] of missing) {
    const entry = registry.find((e) => e.id === id)
    if (!entry) {
      console.warn(`[rig] plugin "${id}" is not in the registry`)
      continue
    }
    try {
      await installFromRegistry(config, entry, enabled)
      console.log(`[rig] installed plugin ${id}`)
    } catch (e) {
      console.warn(`[rig] cannot install plugin "${id}": ${message(e)}`)
    }
  }
}
