import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { QrCode } from "@/components/ui/QrCode";
import { formatHbDate, hanbokShops, pickText } from "@/data/hanbok";
import { useT } from "@/i18n";
import { useLanguage } from "@/lib/language";
import { useApp } from "@/context/AppContext";
import { DURATION_KEY, named } from "@/screens/hanbok/hanbokLabels";

export function HanbokConfirmed() {
  const { newCode, hbSave, setHbSave, setOpenBk, bookings, go } = useApp();
  const t = useT();
  const lang = useLanguage();
  const b = bookings.find((x) => x.code === newCode) || bookings[0];
  const shop = hanbokShops[b.shopIdx];
  function save() {
    if (hbSave !== "idle") return;
    setHbSave("saving");
    window.setTimeout(() => setHbSave("saved"), 900);
  }
  return <div className="screen-pad hb ended"><div className="line-illustration small"><Icon name="check" size={38} /></div><h1>{t("hanbok.confirmed.title")}</h1>
    <div className="hb-qr-card"><strong>{t("hanbok.qr.title")}</strong><QrCode seed={b.code} size={200} label={t("hanbok.qr.title")} /><span className="hb-code">{b.code}</span></div>
    <div className="hb-keep-notice" role="note"><Icon name="info" size={18} /><p><strong>{t("hanbok.confirmed.keepTitle")}</strong><br />{t("hanbok.confirmed.keepBody")}</p></div>
    <Button disabled={hbSave === "saving"} onClick={save}>{hbSave === "saving" ? t("hanbok.confirmed.saving") : t("hanbok.confirmed.save")}</Button>
    {hbSave === "saved" && <div className="hb-saved" role="status"><Icon name="check" size={14} /> {t("hanbok.confirmed.saved")}</div>}
    <div className="guide-stats hb-facts"><div><span>{t("hanbok.confirmed.shop")}</span><strong>{shop.name}</strong></div><div><span>{t("hanbok.confirmed.date")}</span><strong>{formatHbDate(b.date, lang)}</strong></div><div><span>{t("hanbok.confirmed.time")}</span><strong>{b.time}</strong></div><div><span>{t("hanbok.confirmed.duration")}</span><strong>{named(DURATION_KEY, b.duration, t)}</strong></div><div><span>{t("hanbok.confirmed.people")}</span><strong>{b.people}</strong></div><div><span>{t("hanbok.confirmed.status")}</span><strong>{t("hanbok.confirmed.confirmed")}</strong></div><div><span>{t("hanbok.confirmed.code")}</span><strong>{b.code}</strong></div><div><span>{t("hanbok.confirmed.place")}</span><strong className="wrapv">{pickText(shop.pickup, lang)}</strong></div></div>
    <div className="flow-buttons"><Button secondary onClick={() => { setOpenBk(b.code); go("T-65"); }}>{t("hanbok.viewBooking")}</Button><button className="text-button" onClick={() => go("T-10")}>{t("hanbok.backToMap")}</button></div></div>;
}
