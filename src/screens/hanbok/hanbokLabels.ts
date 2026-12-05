import type { MessageKey, TFunction } from "@/i18n";
import type { QuoteLine } from "@/lib/hanbok";

// 한복 화면에서 쓰는 이름표. 상태에는 영어 이름("4 hours", "Classic" …)이 그대로 저장되고, 화면에 보일 때만 그 언어로 바꿈
export const DURATION_KEY: Record<string, MessageKey> = { "2 hours": "hanbok.dur.2h", "4 hours": "hanbok.dur.4h", "Full day": "hanbok.dur.full" };
export const FILTER_KEY: Record<string, MessageKey> = { "Near palace": "hanbok.filter.near", ...DURATION_KEY };
export const OPTION_KEY: Record<string, MessageKey> = { Classic: "hanbok.opt.classic", "Modern fusion": "hanbok.opt.modern", "Royal court": "hanbok.opt.royal" };
export const ACC_KEY: Record<string, MessageKey> = { "Hair accessory": "hanbok.acc.hair", "Traditional bag": "hanbok.acc.bag", "Photo props set": "hanbok.acc.props" };

/** 표에 이름이 있으면 번역한 이름, 없으면 받은 글자 그대로 */
export const named = (table: Record<string, MessageKey>, id: string, t: TFunction): string => (table[id] ? t(table[id]) : id);

export const distText = (m: number, t: TFunction): string => (m >= 1000 ? t("unit.km", { n: (m / 1000).toFixed(1) }) : t("unit.m", { n: m }));

export function lineLabel(line: QuoteLine, t: TFunction): string {
  switch (line.kind) {
    case "adult": return t("hanbok.line.adult", { n: line.n ?? 0 });
    case "child": return t("hanbok.line.child", { n: line.n ?? 0 });
    case "option": return t("hanbok.line.option", { option: named(OPTION_KEY, line.id ?? "", t), n: line.n ?? 0 });
    default: return named(ACC_KEY, line.id ?? "", t);
  }
}
