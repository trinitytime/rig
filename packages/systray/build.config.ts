import { clean, copy, defineBuild, job, json, on, run, set, workspaceDeps } from '@rig-works/build-tools'

const packageJson = {
  exports: {
    '.': {
      types: './lib/index.d.mts',
      default: './lib/index.mjs',
    },
  },
  files: ['./lib/index.mjs', './lib/index.d.mts', 'assets'],
  scripts: null,
  devDependencies: null,
  rig: {
    id: 'systray',
    displayName: 'Systray',
    entry: './lib/index.mjs',
    requires: [],
  },
}

export default defineBuild({
  build: job([
    set({ outDir: 'dist' }),
    clean(),
    run(({ outDir }) => `tsdown src/index.ts --dts --out-dir ${outDir}/lib`),
    on('assets/**', copy()),
    on('README.md', copy()),
    on('LICENSE', copy()),
    on('package.json', [json((pkg) => ({ ...pkg, ...packageJson })), workspaceDeps()]),
  ]),
})
