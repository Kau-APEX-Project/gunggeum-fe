// 앱이 지원하는 언어의 등록표. 언어를 추가할 때 가장 먼저 고치는 곳
// 새 언어를 넣는 순서:
//   1) 아래 목록에 한 줄 추가 (코드는 서버의 language 값과 같게)
//   2) src/i18n/locales/<코드>.json 번역 파일 추가 (en.json 과 같은 키)
//   3) 그 언어의 글자가 Noto Sans 에 없으면 src/main.tsx 에 글꼴 import 추가
//   4) 음성 파일이 있으면 src/lib/audioStore.ts 의 AUDIO_LANGS 에 추가
// 언어 선택 화면(T-01)과 상단 바의 언어 칩은 이 목록을 보고 저절로 따라옴
export const LANGUAGES = [
  { code: "en", nativeName: "English", chip: "EN", htmlLang: "en", dir: "ltr" },
  { code: "th", nativeName: "ไทย", chip: "TH", htmlLang: "th", dir: "ltr" },
] as const;

export type Lang = (typeof LANGUAGES)[number]["code"];
export const DEFAULT_LANG: Lang = "en";

export const isLang = (v: unknown): v is Lang => LANGUAGES.some((l) => l.code === v);
export const langInfo = (code: Lang) => LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];

// 언어 선택 화면에 "준비 중" 으로만 보여 주는 언어 (그 언어의 글자로 적음)
export const COMING_SOON_LANGUAGES = ["Tiếng Việt", "Bahasa Indonesia"];
