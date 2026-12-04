import { Icon } from "@/components/ui/Icon";
import { useApp } from "@/context/AppContext";
import { useT } from "@/i18n";
import { languageLabel, useLanguage } from "@/lib/language";

export function TopBar() {
  const { go } = useApp();
  const lang = useLanguage();
  const t = useT();
  return <header className="topbar">
    <button className="brand" onClick={() => go("T-10")}>GungGeum</button>
    <div className="top-actions">
      <button className="lang" onClick={() => go("T-01")}>{languageLabel[lang]} ▾</button>
      <button className="icon-btn" aria-label={t("topbar.notices")} onClick={() => go("T-50")}><Icon name="bell" /></button>
      <button className="icon-btn" aria-label={t("topbar.passport")} onClick={() => go("T-51")}><Icon name="stamp" /></button>
    </div>
  </header>;
}
