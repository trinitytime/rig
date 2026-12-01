#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'

// rigx create <name>: <name> 폴더 안에 .rig 폴더를 만든다. 이 폴더가 rig 작업 공간이다.
function create(name?: string) {
  if (!name) {
    console.error('사용법: rigx create <name>')
    process.exit(1)
  }
  const rigDir = join(resolve(name), '.rig')
  if (existsSync(rigDir)) {
    console.error(`이미 작업 공간입니다: ${rigDir}`)
    process.exit(1)
  }
  mkdirSync(rigDir, { recursive: true })
  // shortcut: 버전을 latest로 둔다, plugin 패키지의 버전을 정하면 범위로 바꾼다.
  const pkg = { private: true, type: 'module', dependencies: { '@rig-works/plugin': 'latest' } }
  const cwd = dirname(rigDir)
  writeFileSync(join(cwd, 'package.json'), JSON.stringify(pkg, null, 2) + '\n')
  console.log(`작업 공간을 만들었습니다: ${rigDir}`)
  // Windows에서는 npm이 .cmd라서 shell이 필요하다.
  const r = spawnSync('npm', ['install'], { cwd, stdio: 'inherit', shell: process.platform === 'win32' })
  if (r.error || r.status !== 0) {
    console.error(`npm install에 실패했습니다. ${cwd}에서 다시 실행하세요.`)
    process.exit(r.status ?? 1)
  }
}

const { positionals } = parseArgs({ allowPositionals: true })
const [command, ...args] = positionals
if (command === 'create') create(args[0])
else {
  console.error('사용법: rigx create <name>')
  process.exit(1)
}
