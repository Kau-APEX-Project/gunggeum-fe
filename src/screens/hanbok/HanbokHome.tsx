import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { Icon } from "@/components/ui/Icon";
import { hanbokShops, hbHeroImage } from "@/data/hanbok";
import { useT } from "@/i18n";
import { won } from "@/lib/format";
import { useApp } from "@/context/AppContext";
import { HanbokImage } from "@/screens/hanbok/HanbokImage";
import { DURATION_KEY, FILTER_KEY, distText, named } from "@/screens/hanbok/hanbokLabels";

export function HanbokHome() {
  const { hanbokFilters, setHF, go, openShop } = useApp();
  const t = useT();
  const toggle = (f: string) => setHF(hanbokFilters.includes(f) ? hanbokFilters.filter((x) => x !== f) : [...hanbokFilters, f]);
  const durFilters = hanbokFilters.filter((f) => f !== "Near palace");
  const list = hanbokShops.map((s, i) => ({ s, i })).filter(({ s }) => (!hanbokFilters.includes("Near palace") || s.dist <= 300) && (!durFilters.length || durFilters.some((d) => d in s.prices)));
  return <div className="screen-pad hb"><ScreenHeader title="" action={<button className="pill-link" onClick={() => go("T-65")}>{t("hanbok.my")}</button>} />
    <HanbokImage file={hbHeroImage} label={t("hanbok.title")} className="hb-hero" />
    <h1 className="hb-title">{t("hanbok.title")}</h1><p className="hb-sub">{t("hanbok.sub")}</p>
    <div className="no-signup hb-nosignup"><Icon name="check" size={15} /> {t("hanbok.noAccount")}</div>
    <div className="chips wrap hb-filters">{["Near palace", "2 hours", "4 hours", "Full day"].map((f) => <button key={f} className={hanbokFilters.includes(f) ? "selected" : ""} onClick={() => toggle(f)}>{named(FILTER_KEY, f, t)}</button>)}</div>
    <p className="count-label">{t("hanbok.shops", { count: list.length })}</p>
    {list.length === 0 && <div className="hb-empty">{t("hanbok.empty")}</div>}
    {list.map(({ s, i }) => { const offered = Object.keys(s.prices); const pool = durFilters.filter((d) => d in s.prices); const from = Math.min(...(pool.length ? pool : offered).map((d) => s.prices[d]));
      return <button key={s.name} className="hb-card" onClick={() => openShop(i)}><HanbokImage file={s.image} label={s.name} className="hb-thumb" />
        <span className="hb-card-copy"><strong>{s.name}</strong><small>{t("hanbok.card.meta", { dist: distText(s.dist, t), rating: s.rating, reviews: s.reviews })}</small><small>{offered.map((d) => named(DURATION_KEY, d, t)).join(" · ")}</small><b>{t("hanbok.card.from", { price: won(from) })}</b><em>{t("hanbok.card.view")} <Icon name="chevron" size={13} /></em></span></button>; })}
  </div>;
}
