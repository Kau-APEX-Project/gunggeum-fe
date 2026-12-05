import { hanbokShops, hbAcc, hbOptions } from "@/data/hanbok";
import type { HbBooking } from "@/types";

// 가격 계산. 항목 이름은 글자가 아니라 종류(kind)와 값으로 돌려주고, 화면에서 그 언어로 바꿔 보여 줌
export type QuoteLine = { kind: "adult" | "child" | "option" | "acc"; n?: number; id?: string; amount: number };

export function quote(shop: (typeof hanbokShops)[number], b: HbBooking) {
  const adult = shop.prices[b.duration] ?? Object.values(shop.prices)[0];
  const child = Math.round((adult * 0.7) / 1000) * 1000;
  const people = b.adults + b.children;
  const lines: QuoteLine[] = [{ kind: "adult", n: b.adults, amount: adult * b.adults }];
  if (b.children) lines.push({ kind: "child", n: b.children, amount: child * b.children });
  if (hbOptions[b.option]) lines.push({ kind: "option", id: b.option, n: people, amount: hbOptions[b.option] * people });
  b.acc.forEach((a) => lines.push({ kind: "acc", id: a, amount: hbAcc[a] }));
  const sub = lines.reduce((n, l) => n + l.amount, 0);
  const fee = 1000;
  return { adult, child, lines, sub, fee, total: sub + fee };
}
