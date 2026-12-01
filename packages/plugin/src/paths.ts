import path from "node:path";
import { findUp } from "find-up";

/** 현재 폴더에서 상위로 올라가며 찾은 가장 가까운 .rig 폴더. 없으면 undefined (rigx create로 만든다). */
const found = await findUp(".rig", { type: "directory" });

/** 작업 공간 루트: .rig 폴더가 있는 폴더. */
// shortcut: .rig가 없으면 현재 폴더로 대신한다(테스트가 RIG_HOME만 지정해서 import에서 던질 수 없다), 데이터 접근 시점(rigHome)에 던진다.
export const REPO_ROOT = found ? path.dirname(found) : process.cwd();

/** 사용자 데이터 폴더: .rig 폴더. RIG_HOME이 있으면 그 값이 우선한다. */
export function rigHome(): string {
  if (process.env.RIG_HOME) return path.resolve(process.env.RIG_HOME);
  if (!found) throw new Error(".rig not found: run `rigx create <name>` or run inside a workspace");
  return found;
}
