import { useSyncExternalStore } from "react";
import { DEFAULT_LANG, LANGUAGES, isLang, langInfo, type Lang } from "@/i18n/languages";

// 관광객이 T-01 에서 고른 언어. 서버 요청(language), 상단 바 칩, 번역에 사용된다
// 지원하는 언어 목록은 src/i18n/languages.ts 한 곳에서 관리
export type { Lang } from "@/i18n/languages";

const KEY = "gunggeum.lang";
function read(): Lang {
  try { const saved = localStorage.getItem(KEY); return isLang(saved) ? saved : DEFAULT_LANG; } catch { return DEFAULT_LANG; }
}

// 문서 전체의 언어 표시(<html lang>, 글자 방향). 브라우저의 글꼴 선택·줄 나눔·읽어 주기가 이 값을 따름
function applyToDocument(lang: Lang) {
  if (typeof document === "undefined") return;
  const info = langInfo(lang);
  document.documentElement.lang = info.htmlLang;
  document.documentElement.dir = info.dir;
}

let current: Lang = read();
applyToDocument(current);
const listeners = new Set<() => void>();

export const getLanguage = () => current;
export function setLanguage(next: Lang) {
  current = next;
  applyToDocument(next);
  try { localStorage.setItem(KEY, next); } catch { /* 저장 못 해도 동작에는 문제없음 */ }
  listeners.forEach((l) => l());
}

const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
export const useLanguage = () => useSyncExternalStore(subscribe, getLanguage);
/** 언어가 바뀔 때 알림 (화면 밖에서 쓰는 곳: 실시간 자막을 새 언어로 다시 연결 등) */
export const onLanguageChange = subscribe;

export const languageLabel = Object.fromEntries(LANGUAGES.map((l) => [l.code, l.chip])) as Record<Lang, string>;
