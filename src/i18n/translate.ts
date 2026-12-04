// 번역 문구를 찾아 돌려주는 순수한 함수들 (화면·저장소와 무관해서 따로 시험하기 쉬움)
export type Messages = Record<string, string>;
export type Vars = Record<string, string | number>;

// 키에서 문구 찾기. count 가 있으면 그 언어의 복수형 규칙(Intl.PluralRules)으로 key_one / key_other 등을 먼저 찾음
function lookup(dict: Messages | undefined, key: string, lang: string, count?: number): string | undefined {
  if (!dict) return undefined;
  if (count !== undefined) {
    const category = new Intl.PluralRules(lang).select(count);
    const plural = dict[`${key}_${category}`] ?? dict[`${key}_other`];
    if (plural !== undefined) return plural;
  }
  return dict[key];
}

/**
 * 찾는 순서: 선택한 언어의 사전 → 기준 언어(영어) 사전 → 키 자체
 * 그래서 번역이 덜 된 언어도 화면이 비지 않고 영어로 보임
 */
export function translate(key: string, vars: Vars | undefined, dict: Messages | undefined, base: Messages, lang: string): string {
  const count = typeof vars?.count === "number" ? vars.count : undefined;
  const raw = lookup(dict, key, lang, count) ?? lookup(base, key, "en", count) ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole));
}
