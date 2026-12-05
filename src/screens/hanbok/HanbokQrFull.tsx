import { Button } from "@/components/ui/Button";
import { QrCode } from "@/components/ui/QrCode";
import { useT } from "@/i18n";
import { useApp } from "@/context/AppContext";

export function HanbokQrFull() {
  const { qrCode, bookings, go } = useApp();
  const t = useT();
  const b = bookings.find((x) => x.code === qrCode) || bookings[0];
  return <div className="qr-full hb-qr-full screen-pad"><div className="guide-brand">GungGeum</div>
    <strong className="qr-full-title">{t("hanbok.qr.title")}</strong>
    <div className="qr-full-box"><QrCode seed={b.code} size={290} label={t("hanbok.qr.title")} /></div>
    <span className="hb-code big">{b.code}</span><p className="qr-help">{t("hanbok.qr.help")}</p>
    <div className="flow-buttons"><Button secondary onClick={() => go("T-65")}>{t("common.back")}</Button></div></div>;
}
