#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { copyFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'

// rigworks create <name>: <name> 폴더 안에 .rig 폴더를 만든다. 이 폴더가 rig 작업 공간이다.
async function create(name?: string) {
  if (!name) {
    console.error('사용법: rigworks create <name>')
    process.exit(1)
  }
  const rigDir = join(resolve(name), '.rig')
  if (existsSync(rigDir)) {
    console.error(`이미 작업 공간입니다: ${rigDir}`)
    process.exit(1)
  }
  mkdirSync(rigDir, { recursive: true })
  const cwd = dirname(rigDir)
  // shortcut: 소스 기준 경로라서 빌드 결과(dist)에서는 assets를 찾지 못한다, 배포 빌드에 assets 복사를 넣을 때 경로를 맞춘다.
  await Promise.all([
    copyFile(new URL('../assets/package.json.template', import.meta.url), join(cwd, 'package.json')),
    copyFile(new URL('../assets/rig.config.json.template', import.meta.url), join(cwd, 'rig.config.json')),
    copyFile(new URL('../assets/index.mjs', import.meta.url), join(cwd, 'index.mjs')),
    ...['rig.command', 'rig.sh', 'rig.vbs'].map((file) =>
      copyFile(new URL(`../assets/${file}`, import.meta.url), join(cwd, file)),
    ),
  ])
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
if (command === 'create') await create(args[0])
else {
  console.error('사용법: rigworks create <name>')
  process.exit(1)
}
