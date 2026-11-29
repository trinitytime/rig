// shortcut: build-tools의 exports가 src/index.ts를 가리키지 않아 상대 경로로 가져온다, exports를 고치면 패키지 이름으로 바꾼다.
import { clean, copy, defineBuild, job, json, on, run, set, workspaceDeps } from '../build-tools/src/index.ts'

const packageJson = {
  exports: {
    '.': {
      types: './index.d.mts',
      default: './index.mjs',
    },
  },
  files: ['index.mjs', 'index.d.mts', 'assets'],
  scripts: null,
  devDependencies: null,
  rig: {
    id: 'systray',
    displayName: 'Systray',
    entry: './index.mjs',
    requires: [],
  },
}

export default defineBuild({
  build: job([
    set({ outDir: 'dist' }),
    clean(),
    run(({ outDir }) => `tsdown src/index.ts --dts --out-dir ${outDir}`),
    on('assets/**', copy()),
    on('README.md', copy()),
    on('LICENSE', copy()),
    on('package.json', [json((pkg) => ({ ...pkg, ...packageJson })), workspaceDeps()]),
  ]),
})
