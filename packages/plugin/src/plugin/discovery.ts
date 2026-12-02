import fs from 'node:fs'
import path from 'node:path'
import { parseManifest, type PluginManifest } from './manifest.ts'
import { REPO_ROOT, rigHome } from '../paths.ts'

export interface DiscoveredPlugin {
  manifest: PluginManifest
  /** package.json이 있는 폴더 */
  dir: string
  /** 백엔드 엔트리의 절대경로 (없으면 undefined) */
  entry?: string
  source: 'builtin' | 'user' | 'custom'
}

// 코어(이 패키지) 자신. 비활성화하면 안 되므로 목록에서 처음부터 뺀다.
const SELF_DIR = path.resolve(import.meta.dirname, '../..')

export interface DiscoveryError {
  dir: string
  error: string
}

/** 심볼릭 링크를 풀어도 file이 root 안에 있는지. */
function isInside(root: string, file: string): boolean {
  const rel = path.relative(fs.realpathSync(root), fs.realpathSync(file))
  return !rel.startsWith('..') && !path.isAbsolute(rel)
}

function subDirs(dir: string): string[] {
  if (!fs.existsSync(dir)) return []
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() || d.isSymbolicLink())
    .flatMap((d) => {
      const p = path.join(dir, d.name)
      // @scope/name 형태 처리
      return d.name.startsWith('@') ? subDirs(p) : [p]
    })
}

/**
 * 플러그인 탐색 (우선순위 순, 같은 name이면 먼저 발견된 것이 우선):
 *  1. <repo>/packages/* — 내장
 *  2. <RIG_HOME>/plugins/node_modules/* — npm으로 설치한 플러그인
 *  3. customDirs — 사용자가 지정한 임의 위치의 플러그인 폴더
 * 백엔드 엔트리는 package.json의 rig.entry(플러그인 폴더 기준 상대경로)가 가리키는 파일 하나다.
 */
export function discoverPlugins(customDirs: string[] = []): { plugins: DiscoveredPlugin[]; errors: DiscoveryError[] } {
  const plugins: DiscoveredPlugin[] = []
  const errors: DiscoveryError[] = []
  const seen = new Set<string>()

  const add = (dir: string, source: DiscoveredPlugin['source']) => {
    if (path.resolve(dir) === SELF_DIR) return
    const file = path.join(dir, 'package.json')
    if (!fs.existsSync(file)) return
    try {
      const pkg = JSON.parse(fs.readFileSync(file, 'utf8'))
      if (!pkg.rig) return // rig 항목이 없으면 플러그인이 아니다 (core, 호이스팅된 의존성 등)
      const manifest = parseManifest(pkg)
      if (seen.has(manifest.id)) {
        errors.push({ dir, error: `duplicate plugin id "${manifest.id}" (ignored)` })
        return
      }
      seen.add(manifest.id)
      const entry = manifest.entry ? path.resolve(dir, manifest.entry) : undefined
      if (entry && fs.existsSync(entry) && !isInside(dir, entry))
        throw new Error('entry must be inside the plugin folder')
      plugins.push({ manifest, dir, entry, source })
    } catch (e) {
      errors.push({ dir, error: e instanceof Error ? e.message : String(e) })
    }
  }

  for (const dir of subDirs(path.join(REPO_ROOT, 'packages'))) add(dir, 'builtin')

  for (const dir of subDirs(path.join(rigHome(), 'plugins', 'node_modules'))) add(dir, 'user')

  for (const dir of customDirs) add(dir, 'custom') // 사용자가 직접 알려 준 위치

  return { plugins, errors }
}
