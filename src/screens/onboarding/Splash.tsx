import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useApp } from "@/context/AppContext";
import { useT } from "@/i18n";
import { prefetchCamera } from "@/lib/cameraStore";
import { isOnboarded } from "@/lib/onboarding";
import { SHOW_PROTOTYPE } from "@/lib/prototype";
import { setMockGps } from "@/lib/visitStore";

export function Splash() {
  const { go } = useApp();
  const t = useT();
  return <div className="splash screen-pad">
    <img className="splash-mark" src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width={96} height={96} />
    <h1>GungGeum</h1><p style={{ whiteSpace: "pre-line" }}>{t("splash.tagline")}</p>
    <div className="no-signup"><Icon name="check" size={17} /> {t("splash.noSignup")}</div>
    <Button onClick={() => { if (!SHOW_PROTOTYPE) setMockGps(false); prefetchCamera(); go(isOnboarded() ? "T-10" : "T-01"); }}>{isOnboarded() ? t("splash.continue") : t("splash.start")}</Button>
    <button className="guide-entry" onClick={() => go("G-01")}>{t("splash.guideEntry")} <Icon name="chevron" size={15} /></button>
    {/* 시험용: 진짜 GPS 대신 지도 위 조이스틱으로 내 위치를 움직임 (이 방문은 서버 통계에 넣지 않음) */}
    <button className="guide-entry" onClick={() => { setMockGps(true); prefetchCamera(); go(isOnboarded() ? "T-10" : "T-01"); }}>{t("splash.mockEntry")} <Icon name="chevron" size={15} /></button>
  </div>;
}
