# rigworks

Rig 작업 공간을 만들고 구동하는 명령어입니다.

## 빠른 시작

```sh
npx rigworks create my-rig
cd my-rig
./rig.sh        # 맥은 rig.command, Windows는 rig.vbs
```

## 명령어

### `rigworks create <name>`

`<name>` 폴더를 만들고 안에 `.rig` 폴더를 둡니다. 이 폴더가 **Rig 작업 공간**입니다. 이미 `.rig`가 있으면 만들지 않고 종료합니다.

작업 공간에는 다음 파일이 복사되고, 마지막에 `npm install`이 실행됩니다.

| 파일 | 설명 |
|------|------|
| `package.json` | 호스트(`@rig-works/plugin`)와 기본 플러그인의 의존성 |
| `rig.config.json` | 포트와 플러그인 설정 |
| `index.mjs` | `startRig()`로 Rig를 구동하는 진입점 |
| `rig.sh` | 리눅스용 구동 파일 |
| `rig.command` | 맥용 구동 파일 (더블클릭으로 터미널에서 실행) |
| `rig.vbs` | Windows용 구동 파일 (콘솔 창 없이 실행, 출력은 `rig.log`) |

구동 파일은 모두 작업 공간 폴더에서 `node index.mjs`를 실행합니다. Node.js(>=22.18)가 설치되어 있어야 합니다.

## 알려진 한계

- 아직 `create`만 있습니다. 구동은 위의 구동 파일(또는 `node index.mjs`)로 합니다.
- 구동 파일의 실행 권한은 zip으로 묶어 옮기면 사라질 수 있습니다. 그럴 때는 `chmod +x rig.sh rig.command`를 실행하세요.
- 의존성 버전이 `latest`입니다.
