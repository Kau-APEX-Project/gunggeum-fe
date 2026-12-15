import { Icon } from "@/components/ui/Icon";
import { useApp } from "@/context/AppContext";
import { useT } from "@/i18n";
import { languageLabel, useLanguage } from "@/lib/language";
import { setMockGps, useVisit } from "@/lib/visitStore";

export function TopBar() {
  const { go, screen } = useApp();
  const lang = useLanguage();
  const t = useT();
  const visit = useVisit();
  // 시연용 Joystick GPS 토글: 조종판이 있는 지도 화면(T-10, T-13, T-16)에서 항상 보임. 켜면 조이스틱이 나타나고 모의 GPS 로, 끄면 진짜 GPS 로 돌아감
  const showMockToggle = screen === "T-10" || screen === "T-13" || screen === "T-16";
  return <header className="topbar">
    <button className="brand" onClick={() => go("T-10")}>GungGeum</button>
    <div className="top-actions">
      {showMockToggle && <button className={`mock-top${visit.mock ? " on" : ""}`} aria-pressed={visit.mock} aria-label="Joystick GPS" onClick={() => setMockGps(!visit.mock)}><b />GPS</button>}
      <button className="lang" onClick={() => go("T-01")}>{languageLabel[lang]} ▾</button>
      <button className="icon-btn" aria-label={t("topbar.notices")} onClick={() => go("T-50")}><Icon name="bell" /></button>
      <button className="icon-btn" aria-label={t("topbar.passport")} onClick={() => go("T-51")}><Icon name="stamp" /></button>
    </div>
  </header>;
}
