import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useApp } from "@/context/AppContext";
import { useT } from "@/i18n";

export function CameraDenied() {
  const { setSettingsNote, go, notify } = useApp();
  const t = useT();
  return <div className="screen-pad permission"><ScreenHeader title={t("camera.denied.header")} /><div className="line-illustration"><Icon name="camera" size={50} /></div><h2>{t("camera.denied.title")}</h2><p><strong>{t("camera.denied.required")}</strong><br />{t("camera.denied.body")}</p><div className="bottom-buttons"><Button onClick={() => { setSettingsNote(true); notify(t("camera.denied.opening")); }}>{t("camera.denied.open")}</Button><button className="text-button" onClick={() => go("T-11")}>{t("camera.denied.list")}</button></div></div>;
}
