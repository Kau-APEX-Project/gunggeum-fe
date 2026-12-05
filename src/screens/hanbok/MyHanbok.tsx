import { type FormEvent } from "react";
import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { Button } from "@/components/ui/Button";
import { QrCode } from "@/components/ui/QrCode";
import { formatHbDate, hanbokShops, pickText } from "@/data/hanbok";
import { useT } from "@/i18n";
import { won } from "@/lib/format";
import { useLanguage } from "@/lib/language";
import { DURATION_KEY, named } from "@/screens/hanbok/hanbokLabels";
import { useApp } from "@/context/AppContext";

export function MyHanbok() {
  const { setQrCode, openBk, setOpenBk, cancelAsk, setCancelAsk, lookupMsg, setLookupMsg, bookings, setBookings, go } = useApp();
  const t = useT();
  const lang = useLanguage();
  function lookup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get("code") || "").trim().toUpperCase();
    const hit = bookings.find((b) => b.code === code);
    if (hit) { setOpenBk(hit.code); setLookupMsg(t("hanbok.my.found", { code: hit.code })); } else setLookupMsg(t("hanbok.my.notFound"));
  }
  return <div className="screen-pad hb"><ScreenHeader title={t("hanbok.my.title")} /><p className="intro">{t("hanbok.my.intro")}</p>
    {bookings.length === 0 && <div className="hb-empty">{t("hanbok.my.none")}<button className="text-button" onClick={() => go("T-60")}>{t("hanbok.my.browse")}</button></div>}
    {bookings.map((b) => { const open = openBk === b.code; const cancelled = b.status === "cancelled"; const shop = hanbokShops[b.shopIdx];
      return <div className={`bk-card ${cancelled ? "cancelled" : ""}`} key={b.code}>
        <div className="bk-top"><span className="tag">{cancelled ? t("hanbok.my.cancelled") : t("hanbok.my.upcoming")}</span><b>{b.code}</b></div>
        <strong className="bk-shop">{shop.name}</strong>
        {!cancelled && <div className="bk-qr"><QrCode seed={b.code} size={92} label={t("hanbok.qr.title")} /><div><b>{t("hanbok.qr.title")}</b><span className="hb-code">{b.code}</span><Button secondary onClick={() => { setQrCode(b.code); go("T-65A"); }}>{t("hanbok.my.showQr")}</Button></div></div>}
        <div className="bk-rows"><div><span>{t("hanbok.confirmed.time")}</span><b>{formatHbDate(b.date, lang)} · {b.time}</b></div><div><span>{t("hanbok.pay.duration")}</span><b>{named(DURATION_KEY, b.duration, t)}</b></div><div><span>{t("hanbok.confirmed.people")}</span><b>{b.people}</b></div><div><span>{t("hanbok.my.payStatus")}</span><b className={cancelled ? "" : "paid"}>{cancelled ? t("hanbok.my.refund") : t("hanbok.my.paid")}</b></div></div>
        {open && <div className="bk-open"><p>{t("hanbok.my.pickupAt", { place: pickText(shop.pickup, lang) })}</p><p>{t("hanbok.my.totalPaid", { total: won(b.total) })}</p>{!cancelled && <p>{t("hanbok.my.showQrNote")}</p>}</div>}
        {cancelAsk === b.code && <div className="bk-confirm"><p>{t("hanbok.my.cancelAsk")}</p><div><Button secondary onClick={() => setCancelAsk(null)}>{t("hanbok.my.keep")}</Button><Button onClick={() => { setBookings(bookings.map((x) => x.code === b.code ? { ...x, status: "cancelled" } : x)); setCancelAsk(null); }}>{t("hanbok.my.yesCancel")}</Button></div></div>}
        {cancelAsk !== b.code && <div className="bk-actions"><Button secondary onClick={() => setOpenBk(open ? null : b.code)}>{open ? t("hanbok.my.hide") : t("hanbok.viewBooking")}</Button>{!cancelled && <button className="bk-cancel" onClick={() => setCancelAsk(b.code)}>{t("hanbok.my.cancelBooking")}</button>}</div>}
      </div>; })}
    <form className="hb-lookup" onSubmit={lookup}><label className="field-label">{t("hanbok.my.lookup")}<input name="code" placeholder={t("hanbok.my.placeholder")} autoComplete="off" className="code-input" /></label><Button secondary>{t("hanbok.my.find")}</Button>{lookupMsg && <p className="hb-lookup-msg">{lookupMsg}</p>}</form>
    <div className="flow-buttons"><button className="text-button" onClick={() => go("T-60")}>{t("hanbok.my.another")}</button></div></div>;
}
