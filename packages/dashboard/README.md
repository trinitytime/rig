# dashboard

다른 플러그인이 선언한 JSON으로 웹 화면을 그려 주는 Rig 플러그인입니다.
플러그인은 HTML을 만들지 않고, shared의 `dashboard:page` 공간에 **화면 JSON**을 쓰면 됩니다. 컨트롤(토글, 입력, 버튼 등)을 조작하면 그 플러그인에 **신호(signal)** 가 전달됩니다. `requires` 선언은 필요 없습니다.

```
플러그인 ──shared.set──▶ dashboard:page / dashboard:menu ──▶ 브라우저(/dashboard/<key>)
플러그인 ◀──signal.on─── <플러그인 id>:<화면 key>:<컨트롤 id> ◀── 사용자 조작
```

## 빠른 시작

```ts
import type { RigPlugin } from '@rig-works/plugin'

const plugin: RigPlugin = async (ctx) => {
  // 1. 화면 등록: /dashboard/hello 로 열린다
  await ctx.shared.set('dashboard:page', 'hello', {
    title: 'Hello',
    items: [
      { type: 'toggle', id: 'enabled', label: '사용', value: false },
      { type: 'button', id: 'run', text: '실행', variant: 'primary' },
    ],
  })

  // 2. 사이드바 메뉴 등록
  await ctx.shared.set('dashboard:menu', 'hello', { name: 'Hello', page: 'hello' })

  // 3. 조작 받기: <내 플러그인 id>:<화면 key>:<컨트롤 id>
  ctx.signal.on('myplugin:hello:enabled', (e) => ctx.log.info('enabled =', e.value))
  ctx.signal.on('myplugin:hello:run', () => ctx.log.info('run'))
}
export default plugin
```

> 신호 이름 앞은 화면을 등록한 **플러그인 id**(package.json의 `rig.id`)입니다. 위 예시의 `myplugin`을 자신의 id로 바꿔 쓰세요.

## 화면 정의

타입 `DashboardPage`, `DashboardItem`, `DashboardMenuItem` 등은 패키지에서 내보냅니다. `import type { DashboardPage } from '@rig-works/dashboard'`로 가져와 쓸 수 있습니다.

### 화면 (`dashboard:page`)

- 공간: `dashboard:page`
- key: 화면마다 하나. 영문자, 숫자, `.`, `-`, `_` 1~64자. 이 값이 주소 `/dashboard/<key>`가 되고, 이벤트 신호 이름에도 들어갑니다.
- value: 아래 형태의 JSON 객체. `items` 배열이 없는 값은 화면으로 인정하지 않습니다.

| 필드 | 타입 | 설명 |
|---|---|---|
| `title` | string | 화면 제목. 없으면 key를 씁니다 |
| `description` | string | 제목 아래 설명 |
| `status` | `{ text, tone? }` | 제목 옆 상태 배지 |
| `items` | array | 본문 항목 (아래 참고) |

`/dashboard/`(key 없이)는 제목 순으로 첫 번째 화면을 보여 줍니다. 없는 key는 404입니다.

### 메뉴 (`dashboard:menu`)

- 공간: `dashboard:menu`, key: 항목마다 하나 (key 규칙은 화면과 같음)
- value: `{ "name": "Hello", "page": "hello", "order": 10 }`

| 필드 | 타입 | 설명 |
|---|---|---|
| `name` | string | 메뉴에 보이는 이름 |
| `page` | string | 이동할 화면 key |
| `order` | number | 정렬 순서. 작을수록 위, 기본 0, 같으면 `name` 순 |

메뉴와 화면은 독립입니다. 메뉴 없이도 주소로 열 수 있고, 없는 화면을 가리키는 메뉴도 그대로 나옵니다. 형태가 틀린 메뉴 값은 건너뜁니다.

### 항목 (`items`)

항목은 `type`으로 구분합니다. 모르는 `type`은 건너뜁니다.

**표시 항목**

| type | 필드 | 설명 |
|---|---|---|
| `heading` | `text`, `level?` (2 \| 3) | 소제목 |
| `text` | `text`, `muted?` | 문단. `muted`면 흐리게 |
| `divider` | | 구분선 |
| `badge` | `text`, `tone?` | 배지. `tone`은 `success` \| `warning` \| `danger` |
| `section` | `title`, `description?`, `open?`, `items` | 접이식 묶음. `open: false`면 접힌 채로 시작. `items`에 항목을 다시 넣을 수 있습니다 |

**컨트롤** (조작할 수 있는 항목)

| type | 필드 | 이벤트 `value` |
|---|---|---|
| `toggle` | `value?` (boolean) | `true` / `false` |
| `input` | `inputType?` (`text` \| `number` \| `password`), `value?`, `placeholder?`, `min?`, `max?`, `pattern?`, `required?` | 문자열. `number`는 숫자(비우면 `null`) |
| `textarea` | `value?`, `rows?`, `required?` | 문자열 |
| `select` | `options` (문자열 또는 `{ value, label? }` 배열), `value?` | 선택한 `value` 문자열 |
| `button` | `text?`, `variant?` (`primary` \| `danger`) | 없음 (`null`) |
| `list` | `items: { label, badge?: { text, tone? } }[]` | 읽기 전용 |
| `table` | `columns: string[]`, `rows: (string \| number)[][]` | 읽기 전용 |

모든 컨트롤은 `id`, `disabled`, `error`를 공통으로 가집니다.

- `id`: 이벤트 이름에 쓰입니다. **없으면 읽기 전용**이라 신호가 나가지 않습니다.
- `disabled`: `true`면 조작할 수 없습니다.
- `error`: 있으면 컨트롤 아래에 오류 문구로 보입니다.

**행 (row)**

컨트롤은 한 줄(row)에 담겨 그려집니다. 두 가지 방법이 있습니다.

```jsonc
// 1. 컨트롤에 라벨을 바로 붙이면 컨트롤 하나만 든 row가 됩니다
{ "type": "toggle", "id": "enabled", "label": "사용", "description": "끄면 동작하지 않습니다" }

// 2. row로 라벨 하나에 컨트롤 여러 개를 묶습니다
{
  "type": "row", "label": "Systray", "meta": "v0.0.0 · buwon", "description": "시스템 트레이 메뉴",
  "items": [
    { "type": "toggle", "id": "toggle-systray", "value": true },
    { "type": "button", "id": "remove-systray", "text": "삭제", "variant": "danger", "disabled": true }
  ]
}
```

| 필드 | 설명 |
|---|---|
| `label` | 왼쪽 라벨. 줄의 첫 입력 컨트롤(toggle, input, textarea, select)과 연결됩니다 |
| `meta` | 라벨 옆의 부연 |
| `description` | 라벨 아래 설명 |

`textarea`, `list`, `table`이 들어 있는 줄은 컨트롤이 라벨 아래 한 줄을 다 씁니다.

### 전체 예시

```json
{
  "title": "Plugins",
  "description": "설치된 플러그인을 켜고 끕니다.",
  "status": { "text": "3/4 활성", "tone": "success" },
  "items": [
    {
      "type": "section",
      "title": "설치된 플러그인",
      "items": [
        {
          "type": "row", "label": "Systray", "meta": "v0.0.0",
          "items": [
            { "type": "toggle", "id": "toggle-systray", "value": true },
            { "type": "button", "id": "remove-systray", "text": "삭제", "variant": "danger", "disabled": true }
          ]
        }
      ]
    }
  ]
}
```

이 화면은 dashboard가 기본으로 등록하는 `plugins` 화면(`src/plugins-page.ts`)과 같은 모양입니다.

## 이벤트 연결

### 신호 이름

컨트롤을 조작하면 아래 이름의 신호가 발행됩니다.

```
<화면을 등록한 플러그인 id>:<화면 key>:<컨트롤 id>
```

예: 플러그인 `myplugin`이 key `hello` 화면에 `id: "enabled"` 토글을 넣었다면 `myplugin:hello:enabled`.
앞에 플러그인 id가 붙으므로 플러그인끼리 화면 key나 컨트롤 id가 겹쳐도 신호가 섞이지 않습니다.

- 컨트롤 `id`는 영문자, 숫자, `.`, `-`, `_` 1~64자여야 합니다. 어긋나면 요청이 400으로 거부됩니다.
- 화면의 소유자는 shared의 소유권 규칙을 따릅니다. 화면 key를 **처음 쓴 플러그인**이 소유자이고, 그 플러그인의 신호로 전달됩니다.

### 받는 쪽

```ts
ctx.signal.on('myplugin:hello:enabled', (e) => {
  // e.value: 위 표의 "이벤트 value"
})
```

payload는 항상 `{ value }`입니다. 값이 없으면(`button`) `value`는 `null`입니다.

### 언제 발행되는가

| 컨트롤 | 발행 시점 |
|---|---|
| `toggle`, `select` | 값을 바꾼 즉시 |
| `input`, `textarea` | 값을 바꾸고 포커스가 빠질 때(`change`) |
| `button` | 클릭할 때 |

- `input`의 `required`, `min`, `max`, `pattern` 검사에 실패하면 신호를 보내지 않고 브라우저의 검증 안내만 보입니다. 서버에서 한 번 더 검증하지는 않으므로 받는 쪽에서도 `value`를 확인하세요.
- 신호는 전달만 합니다. 브라우저에서 바꾼 값은 그 화면에만 남을 뿐, 저장하지 않습니다.

### 화면을 갱신하는 법

상태는 플러그인이 가집니다. 신호를 받아 처리한 뒤 **같은 key로 화면을 다시 쓰면** 열려 있는 브라우저가 알아서 갱신됩니다.

```ts
let enabled = false
const render = () =>
  ctx.shared.set('dashboard:page', 'hello', {
    title: 'Hello',
    status: { text: enabled ? '켜짐' : '꺼짐', tone: enabled ? 'success' : 'warning' },
    items: [{ type: 'toggle', id: 'enabled', label: '사용', value: enabled }],
  })

await render()
ctx.signal.on('myplugin:hello:enabled', (e) => {
  enabled = e.value === true
  render()
})
```

잘못된 입력을 알리려면 같은 방법으로 컨트롤에 `error`를 넣어 다시 씁니다.

```ts
{ type: 'input', id: 'port', label: '포트', value: 99999, error: '1~65535 사이여야 합니다' }
```

화면이나 메뉴를 지우려면 `ctx.shared.delete('dashboard:page', key)` 또는 `ctx.shared.set('dashboard:page', key, null)`을 호출합니다. 값을 쓴 플러그인이 비활성화되면 그 플러그인의 화면과 메뉴는 함께 사라집니다.

## 동작

- 화면이나 메뉴가 바뀌면 서버가 SSE(`/dashboard/api/events`)로 브라우저에 알립니다. 연속된 변경은 1초 안에 하나로 묶습니다.
- 브라우저는 알림을 받으면 화면을 다시 받아 **바뀐 컨트롤만** 교체합니다. 입력 중인 컨트롤은 건드리지 않습니다.
- 항목 구성(개수, 순서)이 바뀌면 본문 전체를 교체합니다. 이때 `section`의 접힘 상태는 초기화됩니다.
- 보고 있던 화면이 지워지면 페이지를 새로 고칩니다.
- 모든 값은 외부 입력으로 보고 문자열로 바꿔 그리며 HTML은 이스케이프합니다. 스키마를 검증하지는 않으므로 형태가 틀려도 오류 없이 해당 항목만 건너뜁니다.

## 이 플러그인이 하는 일

- `/dashboard/`에서 위 화면들을 서빙하고, 코어가 `/` 요청을 `/dashboard`로 보내도록 shared `http`의 `/`를 등록합니다.
- 기본 화면 `plugins`를 등록합니다. 지금은 고정된 더미 데이터입니다.
- 트레이 메뉴에 `Dashboard` 항목(`tray:menu`, 신호 `dashboard:open`)을 넣어, 클릭하면 기본 브라우저로 대시보드를 엽니다.
- 주소(host, port)는 코어가 shared `http`에 알린 값으로 만듭니다.

## 제한

- 사이드바 하위 메뉴, 화면 안의 탭, 컨트롤의 즉시 검증(서버 측)은 지원하지 않습니다.
