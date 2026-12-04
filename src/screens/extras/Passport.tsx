import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { usePlaces } from "@/data/places";
import { PASSPORT_PLACES } from "@/data/passport";
import { useApp } from "@/context/AppContext";
import { useT } from "@/i18n";
import { placeName } from "@/i18n/labels";
import { useLanguage } from "@/lib/language";
import { SHOW_PROTOTYPE } from "@/lib/prototype";
import { useVisit } from "@/lib/visitStore";

// 디지털 여권: 12곳 중 GPS 방문 판정으로 스탬프를 받은 곳이 "VISITED" 로 바뀜
export function Passport() {
  const { notify } = useApp();
  const { visited } = useVisit();
  const { places } = usePlaces();
  const t = useT();
  const lang = useLanguage();
  const done = PASSPORT_PLACES.filter((p) => visited.includes(p.id)).length;
  // 이름은 건물 데이터에서 선택한 언어로 찾고, 아직 못 받았거나 없으면 여권 목록의 영어 이름
  const nameOf = (p: { id: string; en: string }) => { const place = places.find((x) => x.id === p.id); return place ? placeName(place, lang) : p.en; };
  return <div className="screen-pad"><ScreenHeader title={t("passport.title")} /><div className="passport-head"><div><strong>{done} <span>{t("passport.progress", { total: PASSPORT_PLACES.length })}</span></strong><p>{t("passport.keep")}</p></div><Icon name="stamp" size={42} /></div><div className="stamp-grid">{PASSPORT_PLACES.map((p) => { const v = visited.includes(p.id); return <div className={v ? "visited" : ""} key={p.id}><span><Icon name="tour" size={24} /></span><strong>{nameOf(p)}</strong><small>{v ? t("passport.visited") : t("passport.notVisited")}</small></div>; })}</div>{SHOW_PROTOTYPE && <Button secondary onClick={() => notify("Passport link copied (simulated).")}>Share passport</Button>}</div>;
}
