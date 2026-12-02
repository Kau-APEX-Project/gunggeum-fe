import { useEffect, useRef, useState } from "react";
import "@/styles/connect.css";
import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Photo } from "@/components/ui/Photo";
import { buildings } from "@/data/buildings";
import { useApp } from "@/context/AppContext";
import { assetUrl } from "@/lib/assets";
import { useCard } from "@/lib/cards";
import { useLanguage } from "@/lib/language";
import { startNavigation, useNav } from "@/lib/navStore";
import type { PlannedStop } from "@/lib/routeStore";
import { AnswerText } from "@/screens/ask/AnswerText";
import { MapView } from "@/screens/map/MapView";

const REASON: Record<string, string> = { time: "not enough time", path: "no walking path", unknown: "not available" };
const CLAMP = 160; // 긴 설명은 앞부분만 보이고 "Read more" 로 펼침

// 지도에서 고른 번호의 사진·설명 (전각이면 서버 카드 b-<serial>, 자연 지점은 이름과 머무는 시간만)
function StopCard({ stop, index, onClose }: { stop: PlannedStop; index: number; onClose: () => void }) {
  const { goToPlace } = useApp();
  const lang = useLanguage();
  const hasCard = stop.serial != null;
  const card = useCard(hasCard ? `b-${stop.serial}` : null);
  const c = card.card;
  const [expanded, setExpanded] = useState(false);
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  const name = lang === "th" && stop.name.th ? stop.name.th : stop.name.en;
  const body = c ? (lang === "th" ? c.text_th ?? c.text_en : c.text_en) ?? c.text : "";
  const long = body.length > CLAMP;
  const shown = expanded || !long ? body : `${body.slice(0, CLAMP).trimEnd()}…`;
  const photoOk = !!c?.photo && failedPhoto !== c.photo;
  return <section className="stop-card" aria-label={`Stop ${index + 1}: ${name}`}>
    <button className="sheet-close" onClick={onClose} aria-label="Close"><Icon name="close" size={18} /></button>
    {hasCard && (photoOk
      ? <div className="stop-photo"><img src={assetUrl(c!.photo!)} alt={name} onError={() => setFailedPhoto(c!.photo ?? null)} /></div>
      : <Photo label={name} className="stop-photo" />)}
    {photoOk && (c?.photo_source || c?.photo_license) && <p className="photo-caption" style={{ margin: "4px 14px 0" }}>Photo: {[c?.photo_source, c?.photo_license].filter(Boolean).join(" · ")}</p>}
    <div className="stop-card-body">
      <span className="tag">{stop.nature ? "Nature" : "Building"}</span>
      <h2>{index + 1}. {name}</h2>
      <p className="korean">{stop.name.ko} · About {stop.stayMin} min here</p>
      {hasCard && card.status === "loading" && <p className="card-status" role="status">Loading…</p>}
      {hasCard && card.status === "error" && <><p className="card-status">We couldn't load the description.</p><button className="text-link" onClick={card.reload}>Try again</button></>}
      {c && <p className="stop-text">{shown}</p>}
      {c && long && <button className="read-more" onClick={() => setExpanded(!expanded)}>{expanded ? "Show less" : "Read more"}</button>}
      {hasCard && <button className="text-link" onClick={() => goToPlace(stop.id)}>Open building guide <Icon name="chevron" size={16} /></button>}
    </div>
  </section>;
}

// T-15 추천 경로 결과. 코스를 만들어 왔으면 진짜 결과를, 시안 목록에서 열었으면 예전 예시를 보여 줌
export function RouteResult() {
  const { go, setNoun } = useApp();
  const lang = useLanguage();
  const { plan } = useNav();
  const [sel, setSel] = useState<number | null>(null); // 지도·목록에서 고른 번호 (0부터)
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { setSel(null); }, [plan]);          // 새 코스를 만들면 선택을 비움

  if (!plan) {
    const stops = ["Geunjeongjeon", "Sajeongjeon", "Gyeonghoeru", "Hyangwonjeong"];
    return <div className="screen-pad"><ScreenHeader title="Your palace route" /><div className="route-summary"><strong>4 stops</strong><span>About 58 min · 1.4 km</span></div>
      <div className="stop-list">{stops.map((stop, i) => <div className="stop" key={stop}><div className="stop-number">{i + 1}</div><div><strong>{stop}</strong><small>{buildings.find((b) => b[0] === stop)?.[3]} · {buildings.find((b) => b[0] === stop)?.[4]} audio</small></div>{i < stops.length - 1 && <span className="walk">····· {4 + i * 2} min walk</span>}</div>)}</div>
      <div className="bottom-buttons"><Button onClick={() => go("T-16")}><Icon name="route" /> Start navigation</Button></div>
    </div>;
  }

  const nameOf = (s: { name: { en: string; th: string } }) => (lang === "th" && s.name.th ? s.name.th : s.name.en);
  const empty = plan.stops.length === 0;
  const picked = sel !== null ? plan.stops[sel] : undefined;
  // 목록에서 고르면 위쪽 카드가 보이도록 올려 줌 (지도에서 고를 때는 이미 보이는 자리)
  const pickFromList = (i: number) => {
    setSel(i);
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    top.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  };
  return <div className="screen-pad"><ScreenHeader title="Your palace route" />
    <div className="route-summary"><strong>{plan.stops.length} {plan.stops.length === 1 ? "stop" : "stops"}</strong><span>About {Math.round(plan.minutes)} min · {(plan.meters / 1000).toFixed(1)} km</span></div>
    {plan.fromGate && <p className="route-note">We couldn't find your position inside the palace, so this route starts and ends at Gwanghwamun Gate.</p>}
    {!empty && <div ref={top} className="route-top">
      <div className="route-map"><MapView preview selected={sel} onPickStop={setSel} /></div>
      {picked ? <StopCard key={picked.id} stop={picked} index={sel as number} onClose={() => setSel(null)} />
        : <p className="route-hint">Tap a number on the map or in the list to see its photo and description.</p>}
    </div>}
    <div className="bot-copy" style={{ margin: "14px 0" }}><AnswerText text={plan.answer} onCard={(id) => setNoun(`card:${id}`)} /></div>
    {empty ? <p className="form-notice" role="alert">We couldn't fit any stops into {plan.limitMin} minutes. Try a longer time.</p>
      : <div className="stop-list">{plan.stops.map((stop, i) => <div className={`stop pickable${i === sel ? " selected" : ""}`} key={stop.id} role="button" tabIndex={0} aria-pressed={i === sel}
          onClick={() => pickFromList(i)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickFromList(i); } }}>
          <div className="stop-number">{i + 1}</div><div><strong>{nameOf(stop)}</strong><small>About {stop.stayMin} min here</small></div>{i < plan.stops.length - 1 && <span className="walk">····· {Math.max(1, Math.round(plan.stops[i + 1].walkMin))} min walk</span>}</div>)}</div>}
    {plan.dropped.length > 0 && !empty && <p className="route-note">{plan.dropped.length} {plan.dropped.length === 1 ? "stop was" : "stops were"} left out to fit your time ({plan.dropped.map((d) => `${d.name}: ${REASON[d.reason]}`).join(", ")}).</p>}
    <div className="bottom-buttons">{empty
      ? <Button onClick={() => go("T-14")}>Change my request</Button>
      : <><Button onClick={() => { void startNavigation(); go("T-16"); }}><Icon name="route" /> Start navigation</Button>
        <Button secondary onClick={() => go("T-14")}>Create a new route</Button></>}</div>
  </div>;
}
