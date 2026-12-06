import { type ReactNode } from "react";
import "@/styles/sticky-header.css";
import { Icon } from "@/components/ui/Icon";
import { useApp } from "@/context/AppContext";
import { useT } from "@/i18n";

export function ScreenHeader({ title, action }: { title: string; action?: ReactNode }) {
  const { back } = useApp();
  const t = useT();
  return <div className="screen-header"><button onClick={back} aria-label={t("common.back")}><Icon name="arrow" /></button><h1>{title}</h1>{action || <span className="header-spacer" />}</div>;
}
