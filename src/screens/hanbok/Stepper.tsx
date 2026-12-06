import { useT } from "@/i18n";

export function Stepper({ label, sub, value, min, onChange }: { label: string; sub: string; value: number; min: number; onChange: (n: number) => void }) {
  const t = useT();
  return <div className="stepper"><span><strong>{label}</strong><small>{sub}</small></span><div><button aria-label={t("hanbok.fewer", { label })} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button><b>{value}</b><button aria-label={t("hanbok.more", { label })} disabled={value >= 8} onClick={() => onChange(value + 1)}>+</button></div></div>;
}
