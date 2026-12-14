import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { formatHbDate, hanbokShops, hbDateISO } from "@/data/hanbok";
import { useT, type MessageKey } from "@/i18n";
import { won } from "@/lib/format";
import { quote } from "@/lib/hanbok";
import { useLanguage } from "@/lib/language";
import { DURATION_KEY, OPTION_KEY, named } from "@/screens/hanbok/hanbokLabels";
import { useApp } from "@/context/AppContext";

const METHODS: [string, MessageKey, MessageKey][] = [["card", "hanbok.pay.card", "hanbok.pay.cardSub"], ["mobile", "hanbok.pay.mobile", "hanbok.pay.mobileSub"], ["other", "hanbok.pay.other", "hanbok.pay.otherSub"]];

export function HanbokPayment() {
  const { shopIdx, bk, payMethod, setPayMethod, paying, setPaying, setNewCode, setHbSave, bookings, setBookings, go } = useApp();
  const t = useT();
  const lang = useLanguage();
  const s = hanbokShops[shopIdx]; const q = quote(s, bk);
  function pay() {
    setPaying(true);
    window.setTimeout(() => {
      const code = `HB-${2841 + (bookings.length - 1) * 17}`;
      setBookings((b) => [{ code, shopIdx, date: hbDateISO(bk.date), time: bk.time, people: bk.adults + bk.children, duration: bk.duration, total: q.total, status: "upcoming" }, ...b]);
      setPaying(false); setHbSave("idle"); setNewCode(code); go("T-64");
    }, 1200);
  }
  const items = [t("hanbok.items.adult", { count: bk.adults }), ...(bk.children ? [t("hanbok.items.child", { count: bk.children })] : [])].join(", ")
    + ` · ${named(OPTION_KEY, bk.option, t)}${bk.acc.length ? ` + ${t("hanbok.items.acc", { count: bk.acc.length })}` : ""}`;
  return <div className="screen-pad hb"><ScreenHeader title={t("hanbok.pay.title")} />
    <div className="hb-breakdown summary"><h3>{t("hanbok.pay.summary")}</h3>
      <div><span>{t("hanbok.pay.shop")}</span><b>{s.name}</b></div><div><span>{t("hanbok.pay.datetime")}</span><b>{formatHbDate(hbDateISO(bk.date), lang)} · {bk.time}</b></div><div><span>{t("hanbok.pay.duration")}</span><b>{named(DURATION_KEY, bk.duration, t)}</b></div>
      <div><span>{t("hanbok.pay.items")}</span><b>{items}</b></div>
      <div><span>{t("hanbok.pay.subtotal")}</span><b>{won(q.sub)}</b></div><div><span>{t("hanbok.fee")}</span><b>{won(q.fee)}</b></div><div className="total"><span>{t("hanbok.total")}</span><strong>{won(q.total)}</strong></div><div className="hb-vat"><span>{t("hanbok.vat")}</span><b>{won(q.vat)}</b></div></div>
    <h3 className="section-title">{t("hanbok.pay.method")}</h3>
    {METHODS.map(([id, title, sub]) => <button key={id} className={`pay-method ${payMethod === id ? "selected" : ""}`} onClick={() => setPayMethod(id)}><span className="radio-dot" /><span><strong>{t(title)}</strong><small>{t(sub)}</small></span></button>)}
    <p className="hb-secure"><Icon name="check" size={13} /> {t("hanbok.pay.secure")}</p>
    <div className="hb-bar solo"><Button disabled={paying} onClick={pay}>{paying ? t("hanbok.pay.processing") : t("hanbok.pay.confirm", { total: won(q.total) })}</Button></div></div>;
}
