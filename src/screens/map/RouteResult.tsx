import { useEffect, useRef, useState } from "react";
import "@/styles/connect.css";
import "@/styles/card-credit.css";
import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Photo } from "@/components/ui/Photo";
import { buildings } from "@/data/buildings";
import { useApp } from "@/context/AppContext";
import { useT } from "@/i18n";
import { localized, placeName } from "@/i18n/labels";
import { assetUrl } from "@/lib/assets";
import { useCard } from "@/lib/cards";
import { useLanguage } from "@/lib/language";
import { setPlan, startNavigation, useNav } from "@/lib/navStore";
import { buildCoursePlan, type PlannedStop } from "@/lib/routeStore";
import { getVisit } from "@/lib/visitStore";
import { AnswerText } from "@/screens/ask/AnswerText";
import { MapView } from "@/screens/map/MapView";

const CLAMP = 160; // 긴 설명은 앞부분만 보이고 "Read more" 로 펼침

// 지도에서 고른 번호의 사진·설명 (전각이면 서버 카드 b-<serial>, 자연 지점은 이름과 머무는 시간만)
function StopCard({ stop, index, onClose }: { stop: PlannedStop; index: number; onClose: () => void }) {
  const { goToPlace } = useApp();
  const lang = useLanguage();
  const t = useT();
  const hasCard = stop.serial != null;
  const card = useCard(hasCard ? `b-${stop.serial}` : null);
  const c = card.card;
  const [expanded, setExpanded] = useState(false);
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  const name = placeName(stop.name, lang);
  const body = c ? localized(c, "text", lang) ?? c.text : "";
  const long = body.length > CLAMP;
  const shown = expanded || !long ? body : `${body.slice(0, CLAMP).trimEnd()}…`;
  const photoOk = !!c?.photo && failedPhoto !== c.photo;
  return <section className="stop-card" aria-label={t("route.stop.aria", { n: index + 1, name })}>
    <button className="sheet-close" onClick={onClose} aria-label={t("common.close")}><Icon name="close" size={18} /></button>
    {hasCard && (photoOk
      ? <div className="stop-photo"><img src={assetUrl(c!.photo!)} alt={name} onError={() => setFailedPhoto(c!.photo ?? null)} /></div>
      : <Photo label={name} className="stop-photo" />)}
    <div className="stop-card-body">
      <span className="tag">{stop.nature ? t("place.type.nature") : t("place.type.building")}</span>
      <h2>{index + 1}. {name}</h2>
      <p className="korean">{stop.name.ko} · {t("route.result.stay", { n: stop.stayMin })}</p>
      {hasCard && card.status === "loading" && <p className="card-status" role="status">{t("common.loading")}</p>}
      {hasCard && card.status === "error" && <><p className="card-status">{t("detail.loadFail")}</p><button className="text-link" onClick={card.reload}>{t("common.tryAgain")}</button></>}
      {(!hasCard || (card.status === "ready" && !body)) && <p className="card-status">{t("route.stop.noText")}</p>}
      {c && <p className="stop-text">{shown}</p>}
      {c && long && <button className="read-more" onClick={() => setExpanded(!expanded)}>{expanded ? t("card.showLess") : t("card.readMore")}</button>}
      {hasCard && <button className="text-link" onClick={() => goToPlace(stop.id)}>{t("detail.openGuide")} <Icon name="chevron" size={16} /></button>}
      {photoOk && (c?.photo_source || c?.photo_license) && <p className="card-credit">{t("photo.credit", { credit: [c?.photo_source, c?.photo_license].filter(Boolean).join(" · ") })}</p>}
    </div>
  </section>;
}

// T-15 추천 경로 결과. 코스를 만들어 왔으면 진짜 결과를, 시안 목록에서 열었으면 예전 예시를 보여 줌
export function RouteResult() {
  const { go, setNoun } = useApp();
  const lang = useLanguage();
  const t = useT();
  const { plan } = useNav();
  const [sel, setSel] = useState<number | null>(null); // 지도·목록에서 고른 번호 (0부터)
  const [refreshing, setRefreshing] = useState(false);   // 코스 소개 글을 지금 언어로 다시 받는 중
  const [refreshFail, setRefreshFail] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { setSel(null); }, [plan]);          // 새 코스를 만들면 선택을 비움

  if (!plan) {
    const stops = ["Geunjeongjeon", "Sajeongjeon", "Gyeonghoeru", "Hyangwonjeong"];
    return <div className="screen-pad"><ScreenHeader title="Your palace route" /><div className="route-summary"><strong>4 stops</strong><span>About 58 min · 1.4 km</span></div>
      <div className="stop-list">{stops.map((stop, i) => <div className="stop" key={stop}><div className="stop-number">{i + 1}</div><div><strong>{stop}</strong><small>{buildings.find((b) => b[0] === stop)?.[3]} · {buildings.find((b) => b[0] === stop)?.[4]} audio</small></div>{i < stops.length - 1 && <span className="walk">····· {4 + i * 2} min walk</span>}</div>)}</div>
      <div className="bottom-buttons"><Button onClick={() => go("T-16")}><Icon name="route" /> Start navigation</Button></div>
    </div>;
  }

  const nameOf = (s: { name: { en: string; th: string } }) => placeName(s.name, lang);
  // 코스는 기기에 저장되므로, 언어를 바꾸면 소개 글이 예전 언어로 남음. 같은 요청을 지금 언어로 다시 받아 바꿀 수 있게 함
  const stale = (plan.lang ?? "en") !== lang;
  async function refresh() {
    if (!plan) return;
    setRefreshing(true);
    setRefreshFail(false);
    try {
      const v = getVisit().position;
      setPlan(await buildCoursePlan(plan.request, v ? [v.lng, v.lat] : null));
    } catch (e) {
      console.warn("[route] 코스 소개 글을 다시 받지 못했습니다", e);
      setRefreshFail(true);
    }
    setRefreshing(false);
  }
  const reason = { time: t("route.reason.time"), path: t("route.reason.path"), unknown: t("route.reason.unknown") };
  const empty = plan.stops.length === 0;
  const picked = sel !== null ? plan.stops[sel] : undefined;
  // 목록에서 고르면 위쪽 카드가 보이도록 올려 줌 (지도에서 고를 때는 이미 보이는 자리)
  const pickFromList = (i: number) => {
    setSel(i);
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    top.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  };
  return <div className="screen-pad"><ScreenHeader title={t("route.result.title")} />
    <div className="route-summary"><strong>{t("route.result.stops", { count: plan.stops.length })}</strong><span>{t("route.result.summary", { min: Math.round(plan.minutes), km: (plan.meters / 1000).toFixed(1) })}</span></div>
    {plan.fromGate && <p className="route-note">{t("route.result.fromGate")}</p>}
    {stale && <div className="route-note">
      <p style={{ margin: 0 }}>{t("route.result.staleLang")}</p>
      <button className="text-link" disabled={refreshing} onClick={refresh}>{refreshing ? t("route.result.refreshing") : t("route.result.refresh")}</button>
      {refreshFail && <p role="alert" style={{ margin: "6px 0 0" }}>{t("route.result.refreshFail")}</p>}
    </div>}
    {!empty && <div ref={top} className="route-top">
      <div className="route-map"><MapView preview selected={sel} onPickStop={setSel} /></div>
      {picked ? <StopCard key={picked.id} stop={picked} index={sel as number} onClose={() => setSel(null)} />
        : <p className="route-hint">{t("route.result.hint")}</p>}
    </div>}
    <div className="bot-copy" style={{ margin: "14px 0" }}><AnswerText text={plan.answer} onCard={(id) => setNoun(`card:${id}`)} /></div>
    {empty ? <p className="form-notice" role="alert">{t("route.result.empty", { limit: plan.limitMin })}</p>
      : <div className="stop-list">{plan.stops.map((stop, i) => <div className={`stop pickable${i === sel ? " selected" : ""}`} key={stop.id} role="button" tabIndex={0} aria-pressed={i === sel}
          onClick={() => pickFromList(i)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickFromList(i); } }}>
          <div className="stop-number">{i + 1}</div><div><strong>{nameOf(stop)}</strong><small>{t("route.result.stay", { n: stop.stayMin })}</small></div>{i < plan.stops.length - 1 && <span className="walk">····· {t("route.result.walk", { n: Math.max(1, Math.round(plan.stops[i + 1].walkMin)) })}</span>}</div>)}</div>}
    {plan.dropped.length > 0 && !empty && <p className="route-note">{t("route.result.dropped", { count: plan.dropped.length, list: plan.dropped.map((d) => `${d.name}: ${reason[d.reason]}`).join(", ") })}</p>}
    <div className="bottom-buttons">{empty
      ? <Button onClick={() => go("T-14")}>{t("route.result.change")}</Button>
      : <><Button onClick={() => { void startNavigation(); go("T-16"); }}><Icon name="route" /> {t("route.result.start")}</Button>
        <Button secondary onClick={() => go("T-14")}>{t("route.result.new")}</Button></>}</div>
  </div>;
}
