import type { ScreenId } from "@/types";

// 새로고침해도 보던 화면에서 다시 시작하게 하는 곳 (일반 웹사이트처럼)
//   화면을 옮길 때마다 지금 화면·앱 안 뒤로가기 기록·고른 건물을 탭을 닫으면 사라지는 sessionStorage 에 둠
//   다시 열 때는 그 화면을 그대로 띄우되, 메모리에만 있던 값이 필요한 화면(카메라 결과, 한복 예약 단계 등)은
//   그 기능의 첫 화면으로 돌려보냄. 온보딩을 끝내지 않은 사람은 처음처럼 시작 화면부터.

const KEY = "gg.screen";
const MAX_HISTORY = 50;
type Saved = { v: 1; screen: ScreenId; history: ScreenId[]; placeId: string | null };

/** 다시 열 때 필요한 값이 남아 있는지 (각 기능의 보관 장소를 직접 읽음) */
export type RestoreCtx = { placeId: string | null; hasLive: boolean; hasAsk: ScreenId | null; hasCourse: boolean; hasGuide: boolean };

const has = (store: Storage | undefined, key: string) => { try { return !!store?.getItem(key); } catch { return false; } };

export function restoreCtx(placeId: string | null, askScreen: ScreenId | null): RestoreCtx {
  return {
    placeId,
    hasLive: has(globalThis.sessionStorage, "gg.liveSession"),
    hasAsk: askScreen,
    hasCourse: has(globalThis.localStorage, "gunggeum.course"),
    hasGuide: has(globalThis.sessionStorage, "gunggeum.guideSession"),
  };
}

/** 저장해 둔 화면을 다시 띄울 화면으로 바꿈. null = 되살리지 않음(시작 화면부터) */
export function restorable(s: ScreenId, c: RestoreCtx): ScreenId | null {
  switch (s) {
    case "T-00": case "T-01": case "T-02": return null;              // 온보딩
    case "T-12": return c.placeId ? "T-12" : "T-11";                  // 건물 안내: 고른 건물이 있어야 함
    case "T-13": case "S-01": case "S-03": return "T-10";             // 도착·오프라인·GPS 약함은 지도 홈이 다시 판단
    case "T-15": return c.hasCourse ? "T-15" : "T-14";                // 코스 결과: 만든 코스가 있어야 함
    case "T-16": return c.hasCourse ? "T-15" : "T-10";                // 길 안내 중이던 상태는 보관하지 않음 > 코스 결과로
    case "T-21": case "T-22": case "S-05": return "T-20";             // 카메라 결과·권한 안내 > 카메라
    case "T-31": case "S-02": case "S-04": return c.hasLive ? "T-31" : "T-30"; // 실시간 자막: 들어간 세션이 있어야 함
    case "T-32": return "T-30";
    case "T-41": case "T-42": case "T-43": case "T-44": case "S-06": return c.hasAsk ?? "T-40"; // 질문: 대화가 남아 있으면 마지막 답 화면
    case "T-61": case "T-62": case "T-63": case "T-64": return "T-60"; // 한복 예약 단계는 메모리에만 있음
    case "T-65A": return "T-65";
    case "G-02": case "G-03": case "G-04": return c.hasGuide ? s : "G-01"; // 해설사: 만든 세션이 있어야 함
    default: return s;                                                // T-10·T-11·T-14·T-20·T-30·T-40·T-50·T-51·T-60·T-65·G-01
  }
}

export function saveScreen(screen: ScreenId, history: ScreenId[], placeId: string | null) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ v: 1, screen, history: history.slice(-MAX_HISTORY), placeId } satisfies Saved)); } catch { /* 저장 못 해도 동작 */ }
}

/** 새로고침 직후 시작할 화면·기록·고른 건물. 되살릴 게 없으면 null */
export function loadScreen(canRestore: (s: ScreenId) => boolean, ctxOf: (placeId: string | null) => RestoreCtx): { screen: ScreenId; history: ScreenId[]; placeId: string | null } | null {
  let saved: Saved;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    saved = JSON.parse(raw) as Saved;
    if (saved?.v !== 1 || typeof saved.screen !== "string" || !Array.isArray(saved.history)) return null;
  } catch { return null; }
  if (!canRestore(saved.screen)) return null;
  const ctx = ctxOf(saved.placeId);
  const screen = restorable(saved.screen, ctx);
  if (!screen) return null;
  // 앱 안 뒤로가기 기록도 같은 규칙으로 바꾸고, 바뀌면서 연달아 같아진 화면은 하나로
  const history: ScreenId[] = [];
  for (const h of saved.history) {
    const r = restorable(h, ctx);
    if (r && history[history.length - 1] !== r) history.push(r);
  }
  while (history[history.length - 1] === screen) history.pop();
  return { screen, history, placeId: screen === "T-12" ? saved.placeId : null };
}
