import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { hanbokShops, pickText } from "@/data/hanbok";
import { useT } from "@/i18n";
import { won } from "@/lib/format";
import { useLanguage } from "@/lib/language";
import { useApp } from "@/context/AppContext";
import { HanbokImage } from "@/screens/hanbok/HanbokImage";
import { DURATION_KEY, distText, named } from "@/screens/hanbok/hanbokLabels";

// 한복 사이즈표(임의 값): 사이즈, 키, 가슴둘레
const SIZES: [string, string, string][] = [["S", "150–158", "82–86"], ["M", "158–166", "86–92"], ["L", "166–174", "92–98"], ["XL", "174–182", "98–104"]];

export function HanbokDetail() {
  const { shopIdx, go } = useApp();
  const t = useT();
  const lang = useLanguage();
  const s = hanbokShops[shopIdx];
  const days = [t("hanbok.day.today"), t("hanbok.day.tomorrow")];
  return <div className="detail-screen hb"><ScreenHeader title={t("hanbok.detail.title")} /><HanbokImage file={s.image} label={s.name} className="hero-photo" />
    <div className="detail-body hb-body"><span className="tag">{t("hanbok.detail.tag")}</span><h1>{s.name}</h1>
    <div className="hb-meta"><span><Icon name="location" size={14} /> {t("hanbok.detail.dist", { dist: distText(s.dist, t) })}</span><span>{t("hanbok.detail.rating", { rating: s.rating, reviews: s.reviews })}</span></div>
    <p className="body-copy">{pickText(s.desc, lang)}</p>
    <h3>{t("hanbok.detail.prices")}</h3><div className="hb-price-list">{Object.entries(s.prices).map(([d, p]) => <div key={d}><span>{named(DURATION_KEY, d, t)}</span><strong>{won(p)}</strong><small>{t("hanbok.detail.perAdult")}</small></div>)}</div>
    <h3>{t("hanbok.detail.included")}</h3><ul className="hb-list">{s.included.map((x) => <li key={x.en}><Icon name="check" size={13} />{pickText(x, lang)}</li>)}</ul>
    <h3>{t("hanbok.size.title")}</h3><table className="hb-size"><thead><tr><th>{t("hanbok.size.size")}</th><th>{t("hanbok.size.height")}</th><th>{t("hanbok.size.chest")}</th></tr></thead><tbody>{SIZES.map(([sz, h, c]) => <tr key={sz}><th scope="row">{sz}</th><td>{h}</td><td>{c}</td></tr>)}</tbody></table><p className="hb-size-note">{t("hanbok.size.note")}</p>
    <h3>{t("hanbok.detail.pickup")}</h3><p className="body-copy">{pickText(s.pickup, lang)}</p>
    <h3>{t("hanbok.detail.times")}</h3><div className="hb-slots">{days.map((day, di) => <div key={di}><b>{day}</b><div className="chips wrap">{["10:00", "11:00", "13:00", "14:00"].slice(di === 0 ? 1 : 0).map((time) => <span className="lang-chip" key={time}>{time}</span>)}</div></div>)}</div>
    <p className="hb-secure"><Icon name="check" size={13} /> {t("hanbok.detail.secure")}</p></div>
    <div className="hb-bar solo"><Button onClick={() => go("T-62")}>{t("hanbok.detail.book")}</Button></div></div>;
}
