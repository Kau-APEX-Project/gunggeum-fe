import { Fragment, createElement, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { getLanguage, useLanguage } from "@/lib/language";
import type { Lang } from "@/i18n/languages";
import en from "@/i18n/locales/en.json";
import { translate, type Messages, type Vars } from "@/i18n/translate";

// 화면에서 쓰는 번역 함수.  const t = useT();  t("language.title")  t("route.result.stops", { count: 3 })
// 이름처럼 굵게 보여야 하는 부분이 문장 가운데 있으면:  t.rich("map.arrived", { name: <strong>{name}</strong> })
// 번역 파일은 src/i18n/locales/<언어코드>.json. 영어(en.json)가 기준이고 나머지 언어는 필요할 때 따로 불러옴
// 복수형 키(list.count_one, list.count_other …)는 화면에서 기본 이름(list.count)으로 부름
type PluralSuffix = "zero" | "one" | "two" | "few" | "many" | "other";
type StripPlural<K> = K extends `${infer Base}_${PluralSuffix}` ? Base : K;
export type MessageKey = StripPlural<keyof typeof en>;
export type TFunction = {
  (key: MessageKey, vars?: Vars): string;
  rich: (key: MessageKey, nodes: Record<string, ReactNode>) => ReactNode;
};

const loaders = import.meta.glob<Messages>(["./locales/*.json", "!./locales/en.json"], { import: "default" });
const dictionaries: Partial<Record<Lang, Messages>> = { en };
const pending = new Map<Lang, Promise<void>>();
const listeners = new Set<() => void>();
let version = 0; // 새 번역 파일이 도착할 때마다 올라감(화면을 다시 그리게 하는 신호)

const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };

/** 그 언어의 번역 파일을 불러옴. 파일이 없거나 실패해도 오류 없이 끝나고, 그 언어는 영어로 보임 */
export function loadLocale(lang: Lang): Promise<void> {
  if (dictionaries[lang]) return Promise.resolve();
  const load = loaders[`./locales/${lang}.json`];
  if (!load) return Promise.resolve();
  let p = pending.get(lang);
  if (!p) {
    p = load()
      .then((messages) => { dictionaries[lang] = messages; version += 1; listeners.forEach((l) => l()); })
      .catch(() => { pending.delete(lang); });
    pending.set(lang, p);
  }
  return p;
}

/** 화면 밖(저장소 등)에서 쓰는 번역 함수. 화면 안에서는 useT 를 쓸 것 */
export function t(key: MessageKey, vars?: Vars, lang: Lang = getLanguage()): string {
  return translate(key, vars, dictionaries[lang], en, lang);
}

// {name} 자리에 글자가 아니라 화면 요소(굵은 글씨 등)를 넣는 번역 (언어마다 이름이 들어가는 위치가 달라서 문장을 둘로 쪼개지 않고 이렇게 씀)
function rich(key: MessageKey, nodes: Record<string, ReactNode>, lang: Lang): ReactNode {
  const template = translate(key, undefined, dictionaries[lang], en, lang);
  return template.split(/\{(\w+)\}/).map((part, i) => (i % 2 === 0 ? part : createElement(Fragment, { key: i }, nodes[part] ?? `{${part}}`)));
}

/** 화면 안에서 쓰는 번역 함수. 언어가 바뀌거나 번역 파일이 도착하면 화면이 다시 그려짐 */
export function useT(): TFunction {
  const lang = useLanguage();
  const loaded = useSyncExternalStore(subscribe, () => version);
  useEffect(() => { void loadLocale(lang); }, [lang]);
  return useMemo(
    () => Object.assign((key: MessageKey, vars?: Vars) => t(key, vars, lang), { rich: (key: MessageKey, nodes: Record<string, ReactNode>) => rich(key, nodes, lang) }),
    [lang, loaded],
  );
}
