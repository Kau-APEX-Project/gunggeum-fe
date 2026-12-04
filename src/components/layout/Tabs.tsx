import { Icon } from "@/components/ui/Icon";
import type { IconName, ScreenId } from "@/types";
import { useApp } from "@/context/AppContext";
import { useT, type MessageKey } from "@/i18n";
import { useOnline } from "@/lib/online";

type TabId = "map" | "scan" | "live" | "ask";

export function Tabs() {
  const { screen, go } = useApp();
  const online = useOnline();
  const t = useT();
  const tabs: [TabId, MessageKey, IconName, ScreenId][] = [["map", "tabs.map", "map", "T-10"], ["scan", "tabs.scan", "camera", "T-20"], ["live", "tabs.liveTour", "tour", "T-30"], ["ask", "tabs.ask", "search", "T-40"]];
  const active: TabId = screen.startsWith("T-2") || screen === "S-05" ? "scan" : screen.startsWith("T-3") || screen === "S-02" || screen === "S-04" ? "live" : screen.startsWith("T-4") || screen === "S-06" ? "ask" : "map";
  const disabled = screen === "S-01" || !online; // 오프라인이면 Live Tour, Ask 는 막음
  return <nav className="tabs">
    {tabs.map(([tab, label, icon, id]) => {
      const isDisabled = disabled && (tab === "live" || tab === "ask");
      return <button key={tab} disabled={isDisabled} className={active === tab ? "active" : ""} onClick={() => go(id)}>
        <Icon name={icon} size={21} /><span>{t(label)}</span>
      </button>;
    })}
  </nav>;
}
