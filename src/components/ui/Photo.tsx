import { useT } from "@/i18n";

export function Photo({ label, className = "" }: { label: string; className?: string }) {
  const t = useT();
  return <div className={`photo-box ${className}`}><span>{t("photo.placeholder", { label })}</span></div>;
}
