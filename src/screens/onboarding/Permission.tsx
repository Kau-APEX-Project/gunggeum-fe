import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useApp } from "@/context/AppContext";
import { useT } from "@/i18n";
import { markOnboarded } from "@/lib/onboarding";
import { startVisitTracking } from "@/lib/visitStore";

export function Permission() {
  const { go } = useApp();
  const t = useT();
  return <div className="screen-pad permission"><ScreenHeader title={t("permission.title")} /><div className="line-illustration"><Icon name="location" size={54} /></div>
    <h2 style={{ whiteSpace: "pre-line" }}>{t("permission.heading")}</h2>
    <p>{t("permission.body")}</p>
    <div className="privacy-note"><Icon name="check" />{t("permission.privacy")}</div>
    <div className="bottom-buttons"><Button onClick={() => { markOnboarded(); startVisitTracking(); go("T-10"); }}>{t("permission.allow")}</Button><button className="text-button" onClick={() => { markOnboarded(); go("T-10"); }}>{t("permission.skip")}</button></div>
  </div>;
}
