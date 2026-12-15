import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { Button } from "@/components/ui/Button";
import { HB_DAYS, formatHbDate, hanbokShops, hbAcc, hbDateISO, hbOptions } from "@/data/hanbok";
import { useT } from "@/i18n";
import { won } from "@/lib/format";
import { quote } from "@/lib/hanbok";
import { useLanguage } from "@/lib/language";
import { Stepper } from "@/screens/hanbok/Stepper";
import { ACC_KEY, DURATION_KEY, OPTION_KEY, lineLabel, named } from "@/screens/hanbok/hanbokLabels";
import { useApp } from "@/context/AppContext";

export function HanbokBooking() {
  const { shopIdx, bk, setBk, go } = useApp();
  const t = useT();
  const lang = useLanguage();
  const s = hanbokShops[shopIdx]; const q = quote(s, bk);
  return <div className="screen-pad hb"><ScreenHeader title={t("hanbok.book.title")} /><p className="intro">{s.name}</p>
    <div className="field-label">{t("hanbok.book.date")}<div className="chips wrap">{Array.from({ length: HB_DAYS }, (_, i) => <button key={i} className={bk.date === i ? "selected" : ""} onClick={() => setBk({ ...bk, date: i })}>{formatHbDate(hbDateISO(i), lang)}</button>)}</div></div>
    <div className="field-label">{t("hanbok.book.time")}<div className="chips wrap">{["10:00", "11:00", "13:00", "14:00"].map((time) => <button key={time} className={bk.time === time ? "selected" : ""} onClick={() => setBk({ ...bk, time })}>{time}</button>)}</div></div>
    <div className="field-label">{t("hanbok.book.duration")}<div className="chips wrap">{Object.keys(s.prices).map((d) => <button key={d} className={bk.duration === d ? "selected" : ""} onClick={() => setBk({ ...bk, duration: d })}>{named(DURATION_KEY, d, t)}</button>)}</div></div>
    <div className="field-label">{t("hanbok.book.people", { n: bk.adults + bk.children })}<Stepper label={t("hanbok.book.adult")} sub={t("hanbok.book.each", { price: won(q.adult) })} value={bk.adults} min={1} onChange={(n) => setBk({ ...bk, adults: n })} /><Stepper label={t("hanbok.book.child")} sub={t("hanbok.book.childSub", { price: won(q.child) })} value={bk.children} min={0} onChange={(n) => setBk({ ...bk, children: n })} /></div>
    <div className="field-label">{t("hanbok.book.option")}<div className="chips wrap">{Object.entries(hbOptions).map(([o, p]) => <button key={o} className={bk.option === o ? "selected" : ""} onClick={() => setBk({ ...bk, option: o })}>{named(OPTION_KEY, o, t)}{p ? ` +${won(p)}` : ""}</button>)}</div></div>
    <div className="field-label">{t("hanbok.book.acc")}{Object.entries(hbAcc).map(([a, p]) => <label className="hb-check" key={a}><input type="checkbox" checked={bk.acc.includes(a)} onChange={() => setBk({ ...bk, acc: bk.acc.includes(a) ? bk.acc.filter((x) => x !== a) : [...bk.acc, a] })} />{named(ACC_KEY, a, t)}<span>+{won(p)}</span></label>)}</div>
    <div className="hb-breakdown"><h3>{t("hanbok.book.breakdown")}</h3>{q.lines.map((l, i) => <div key={i}><span>{lineLabel(l, t)}</span><b>{won(l.amount)}</b></div>)}<div><span>{t("hanbok.fee")}</span><b>{won(q.fee)}</b></div><div className="total"><span>{t("hanbok.total")}</span><strong>{won(q.total)}</strong></div><div className="hb-vat"><span>{t("hanbok.vat")}</span><b>{won(q.vat)}</b></div></div>
    <div className="hb-bar"><div><small>{t("hanbok.total")}</small><strong>{won(q.total)}</strong></div><Button onClick={() => go("T-63")}>{t("hanbok.book.continue")}</Button></div></div>;
}
