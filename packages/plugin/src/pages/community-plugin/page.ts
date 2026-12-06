import type { RegistryEntry } from '../../plugin/defaults.ts'

/** 화면 상태: 목록(없으면 아직 못 가져옴), 진행 중인 항목 id, 마지막 결과 문구, 오류. */
export type InstallState = {
  entries?: RegistryEntry[]
  busyId?: string
  message?: string
  error?: string
  loading: boolean
}

const entryRow = (e: RegistryEntry, installed: boolean, s: InstallState) => ({
  type: 'row',
  label: e.id,
  meta: e.author,
  description: e.description,
  items: installed
    ? [{ type: 'badge', text: '설치됨', tone: 'success' }]
    : [
        {
          type: 'button',
          id: `install-${e.id}`,
          text: s.busyId === e.id ? '설치 중...' : '설치',
          disabled: !!s.busyId,
        },
      ],
})

/** rig-registry 목록을 보여줄 화면 JSON을 만든다. */
export function installPluginPage(s: InstallState, installedIds: Set<string>) {
  return {
    title: 'Community plugins',
    description: 'rig-registry의 플러그인 목록입니다. 설치해도 켜지지 않습니다.',
    items: [
      { type: 'button', id: 'refresh', text: s.loading ? '불러오는 중...' : '새로고침', disabled: s.loading },
      ...(s.message ? [{ type: 'text', text: s.message, muted: true }] : []),
      ...(s.error ? [{ type: 'badge', text: s.error, tone: 'danger' }] : []),
      {
        type: 'section',
        title: '플러그인',
        description: s.entries ? `플러그인 ${s.entries.length}개` : '목록을 가져오지 못했습니다.',
        items: (s.entries ?? []).map((e) => entryRow(e, installedIds.has(e.id), s)),
      },
    ],
  }
}
