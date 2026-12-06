import { typeLabel } from "@/data/places";
import type { MessageKey, TFunction } from "@/i18n";
import type { Lang } from "@/i18n/languages";

// 데이터에 들어 있는 이름·설명을 선택한 언어로 고르는 도구들 (번역 파일이 아니라 서버·데이터가 주는 값을 고름)

/** 장소 이름. 그 언어의 이름(예: th)이 있으면 그것을, 없으면 영어 이름 */
export function placeName(p: { en: string } & { [k: string]: unknown }, lang: Lang): string {
  const own = lang === "en" ? undefined : p[lang];
  return typeof own === "string" && own ? own : p.en;
}

/** 이름 뒤의 괄호 설명을 뗌: "Gwanghwamun (Main Gate)" → "Gwanghwamun" (괄호만 있는 이름이면 그대로) */
export function shortName(name: string): string {
  const cut = name.replace(/\s*[(（].*$/, "").trim();
  return cut || name;
}

/** 서버 카드처럼 name / name_en / name_th, text / text_en / text_th 로 오는 값 고르기: 그 언어 → 영어 → 한국어 원문 */
export function localized(obj: object, field: string, lang: Lang): string | undefined {
  const rec = obj as Record<string, unknown>;
  const pick = (k: string) => { const v = rec[k]; return typeof v === "string" && v ? v : undefined; };
  return (lang === "en" ? undefined : pick(`${field}_${lang}`)) ?? pick(`${field}_en`) ?? pick(field);
}

/** 건물 유형(gate, hall …) 이름. 번역 파일에 place.type.<유형> 이 있으면 그것을, 없으면 예전처럼 영어로 */
export function categoryLabel(category: string, t: TFunction): string {
  const key = `place.type.${category}`;
  const label = t(key as MessageKey);
  return label === key ? typeLabel(category) : label;
}

/**
 * 용어 카드의 분류(서버가 한국어로 줌, 예: "사상·상징·장식"). 번역 파일에 card.category.<분류> 가 있으면 그것을 보여 주고,
 * 없으면 한국어를 그대로 내보내지 않고 "용어(Term)" 로 보여 줌. 새 분류가 생기면 en.json / th.json 에 card.category.<분류> 를 추가
 */
export function termCategoryLabel(category: string | null | undefined, t: TFunction): string {
  if (!category) return t("place.type.term");
  const key = `card.category.${category}`;
  const label = t(key as MessageKey);
  if (label !== key) return label;
  if (import.meta.env.DEV) console.warn(`[i18n] 번역이 없는 카드 분류: ${category} (card.category.${category} 를 추가하세요)`);
  return t("place.type.term");
}
