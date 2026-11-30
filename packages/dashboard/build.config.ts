import { clean, copy, defineBuild, job, json, on, run, set, workspaceDeps } from '@rig-works/build-tools'

const packageJson = {
  exports: {
    '.': {
      types: './lib/index.d.mts',
      default: './lib/index.mjs',
    },
  },
  files: ['./lib'],
  scripts: null,
  devDependencies: null,
  rig: {
    id: 'dashboard',
    displayName: 'Dashboard',
    entry: './lib/index.mjs',
    requires: [],
  },
}

export default defineBuild({
  build: job([
    set({ outDir: 'dist' }),
    clean(),
    run(({ outDir }) => `tsdown src/index.ts --dts --out-dir ${outDir}/lib`),
    // index.mjs가 import.meta.dirname 기준으로 읽으므로 번들 옆에 둔다.
    on('src/rig-ui.css', copy('lib/rig-ui.css')),
    on('src/client.js', copy('lib/client.js')),
    on('README.md', copy()),
    on('LICENSE', copy()),
    on('package.json', [json((pkg) => ({ ...pkg, ...packageJson })), workspaceDeps()]),
  ]),
})
