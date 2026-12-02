import { afterAll, expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'rig-defaults-'))
process.env.RIG_HOME = home
const realFetch = globalThis.fetch
afterAll(() => {
  globalThis.fetch = realFetch
  fs.rmSync(home, { recursive: true, force: true })
})
const { installDefaults } = await import('../src/plugin/defaults.ts')
const { loadInstalled } = await import('../src/plugin/registry.ts')

// 플러그인 하나를 담은 압축 파일을 만든다.
const src = path.join(fs.mkdtempSync(path.join(home, 'src-')), 'package')
fs.mkdirSync(src)
fs.writeFileSync(
  path.join(src, 'package.json'),
  JSON.stringify({ name: 'foo', version: '1.0.0', rig: { id: 'foo', displayName: 'Foo', entry: 'index.ts' } }),
)
fs.writeFileSync(path.join(src, 'index.ts'), 'export default () => {}')
const archive = path.join(home, 'foo.tgz')
execFileSync('tar', ['-czf', archive, '-C', path.dirname(src), 'package'])
const data = fs.readFileSync(archive)
const sha256 = (hash: string) => ({ id: 'foo', version: '1.0.0', archive: 'https://example.com/foo.tgz', sha256: hash })

// 주소별로 응답을 돌려주는 가짜 fetch.
const serve = (manifest: object) => {
  const routes: Record<string, () => Response> = {
    'https://raw.githubusercontent.com/trinitytime/rig-registry/main/community-plugins.json': () =>
      Response.json([{ id: 'foo', manifest: 'https://example.com/manifest.json' }]),
    'https://example.com/manifest.json': () => Response.json(manifest),
    'https://example.com/foo.tgz': () => new Response(data),
  }
  globalThis.fetch = (async (url: string) => routes[url]?.() ?? new Response('', { status: 404 })) as typeof fetch
}

test('해시가 다르면 설치하지 않고, 맞으면 설정대로 켠 상태로 설치한다', async () => {
  const config = { plugins: { foo: true } }
  serve(sha256('0'.repeat(64)))
  await installDefaults(config)
  expect(loadInstalled(config).some((i) => i.id === 'foo')).toBe(false)

  serve(sha256(createHash('sha256').update(data).digest('hex')))
  await installDefaults(config)
  expect(loadInstalled(config)).toContainEqual({ id: 'foo', source: 'user', enabled: true })

  globalThis.fetch = (async () => {
    throw new Error('이미 설치되어 있으면 네트워크를 쓰지 않는다')
  }) as typeof fetch
  await installDefaults(config)
})
