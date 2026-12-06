import type { Config } from '../../config.ts'
import { fetchRegistry, installFromRegistry } from '../../plugin/defaults.ts'
import type { PluginLoader } from '../../plugin/loader.ts'
import { loadInstalled } from '../../plugin/registry.ts'
import { type InstallState, installPluginPage } from './page.ts'

const KEY = 'community-plugin'
const noTrack = () => () => {} // 코어는 프로세스와 수명이 같아 shared 해제 함수는 필요 없다.

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e))

/**
 * 대시보드의 install-plugin 화면: rig-registry의 목록을 보여주고, 설치 버튼을 누르면 꺼진 상태로 설치한다.
 * 목록은 시작할 때와 새로고침을 누를 때 다시 가져온다.
 */
export function initInstallPlugin(loader: PluginLoader, config: Config) {
  loader.shared.set('core', 'dashboard:menu', KEY, { name: 'Community plugins', page: KEY, order: 110 }, noTrack)

  const state: InstallState = { loading: false }
  const show = () => {
    const ids = new Set(loadInstalled(config).map((i) => i.id))
    loader.shared.set('core', 'dashboard:page', KEY, installPluginPage(state, ids), noTrack)
  }
  const on = (name: string, fn: () => void | Promise<void>) => loader.signals.on(`core:${KEY}:${name}`, fn, console)

  // 항목마다 버튼 id가 달라서(install-<id>) 목록을 가져올 때 항목별로 한 번만 구독한다.
  const bound = new Set<string>()
  const bind = (id: string) => {
    if (bound.has(id)) return
    bound.add(id)
    on(`install-${id}`, async () => {
      const entry = state.entries?.find((e) => e.id === id)
      if (state.busyId || !entry) return
      Object.assign(state, { busyId: id, message: undefined, error: undefined })
      show()
      try {
        await installFromRegistry(config, entry, false)
        state.message = `${id}을(를) 설치했습니다 (꺼진 상태).`
      } catch (e) {
        state.error = errorText(e)
      }
      state.busyId = undefined
      show()
    })
  }

  const refresh = async () => {
    if (state.loading) return
    Object.assign(state, { loading: true, message: undefined, error: undefined })
    show()
    try {
      state.entries = await fetchRegistry()
      state.entries.forEach((e) => bind(e.id))
    } catch (e) {
      state.error = errorText(e)
    }
    state.loading = false
    show()
  }

  on('refresh', refresh)
  void refresh()
}
