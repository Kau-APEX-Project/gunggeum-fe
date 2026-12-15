import { useEffect, useRef } from "react";
import { Icon } from "@/components/ui/Icon";
import { MapView } from "@/screens/map/MapView";
import { useApp } from "@/context/AppContext";
import { usePlaces } from "@/data/places";
import { useT } from "@/i18n";
import { placeName } from "@/i18n/labels";
import { setGuideTrack } from "@/lib/audioStore";
import { useLanguage } from "@/lib/language";
import { useNav } from "@/lib/navStore";
import { useOnline } from "@/lib/online";
import { SHOW_HANBOK } from "@/lib/features";
import { SHOW_PROTOTYPE } from "@/lib/prototype";
import { clearArrival, ensureVisitTracking, representative, setManualPoi, useVisit } from "@/lib/visitStore";
import { NoticeBanner } from "@/components/layout/NoticeBanner";
import type { ScreenId } from "@/types";

const ARRIVAL_TOAST_SEC = 8; // 도착 안내가 저절로 사라지기까지(초)

export function MapHome({ state }: { state?: "offline" | "gps" | "arrival" }) {
  const { screen, audio, setAudio, setAudioPlaying, hanbokHidden, setHanbokHidden, servicesOpen, setServicesOpen, go, goToPlace } = useApp();
  const { places } = usePlaces();
  const t = useT();
  const lang = useLanguage();
  const visit = useVisit();
  const online = useOnline();
  const offline = state === "offline" || (!state && !online); // 시안 화면 또는 실제로 인터넷이 끊김
  // 이미 위치 허용을 해 둔 사람은 지도 홈에 들어올 때 방문 판정을 자동으로 시작
  useEffect(() => { ensureVisitTracking(); }, []);
  const weak = !state && visit.tracking === "on" && visit.weakGps; // 실제 위치 정확도가 계속 나쁠 때 (S-03)
  const manual = weak && visit.manualPoi ? places.find((p) => p.id === visit.manualPoi) : undefined; // 목록에서 "I'm here now" 로 고른 장소
  // 길 안내 중이면 안내 화면으로, 만들어 둔 코스가 있으면 그 코스로 돌아감 (다른 메뉴에 다녀와도 고른 코스가 사라지지 않게)
  const nav = useNav();
  const routeFab: { to: ScreenId; label: string } = nav.status === "active" || nav.status === "loading" ? { to: "T-16", label: t("map.fab.resume") }
    : nav.plan && nav.plan.stops.length > 0 ? { to: "T-15", label: t("map.fab.view") } : { to: "T-14", label: t("map.fab.recommend") };
  const arrived = visit.arrival ? representative(places, visit.arrival.poiId) : undefined; // 방금 도착한 장소의 대표 (없으면 시안 예시)
  const play = () => { setGuideTrack(arrived ?? null); setAudio(true); setAudioPlaying(true); if (arrived) goToPlace(arrived.id); else go("T-12"); clearArrival(); };
  // 도착 안내(T-13)는 화면을 누르거나 ARRIVAL_TOAST_SEC 초가 지나면 닫힘 (지도 홈으로 돌아가고 안내 대기를 비움)
  const toastOpen = screen === "T-13";
  const dismissToast = () => { clearArrival(); go("T-10"); };
  const dismissRef = useRef(dismissToast);
  dismissRef.current = dismissToast;
  useEffect(() => {
    if (!toastOpen) return;
    const timer = setTimeout(() => dismissRef.current(), ARRIVAL_TOAST_SEC * 1000);
    return () => clearTimeout(timer);
  }, [toastOpen, visit.arrival?.t]);
  return <div className="map-screen">
    {offline && <div className="state-banner"><strong>{t("map.offline.title")}</strong> {t("map.offline.body")}</div>}
    {manual && <div className="state-banner"><strong>{t("map.gps.setTitle", { name: placeName(manual, lang) })}</strong> {t("map.gps.setBody")}<button onClick={() => go("T-11")}>{t("map.gps.change")}</button><button onClick={() => setManualPoi(null)}>{t("map.gps.useGps")}</button></div>}
    {(state === "gps" || (weak && !manual)) && <div className="state-banner"><strong>{t("map.gps.title")}</strong> {t("map.gps.body")}<button onClick={() => go("T-11")}>{t("map.gps.choose")}</button></div>}
    {!state && !weak && !offline && <NoticeBanner />}
    <div className="map-tools"><button onClick={() => go("T-11")}><Icon name="list" size={17} /> {t("map.list")}</button>
      {SHOW_HANBOK && !state && <button onClick={() => setServicesOpen(!servicesOpen)} aria-expanded={servicesOpen}><Icon name="compass" size={17} /> {t("hanbok.map.services")}</button>}
      {SHOW_HANBOK && !state && servicesOpen && <div className="services-menu"><button onClick={() => { setServicesOpen(false); go("T-60"); }}>{t("hanbok.map.rental")} <Icon name="chevron" size={13} /></button></div>}</div>
    <MapView />
    {SHOW_HANBOK && !state && screen === "T-10" && !hanbokHidden && <div className="hanbok-card"><div><strong>{t("hanbok.map.cardTitle")}</strong><small>{t("hanbok.map.cardSub")}</small><button className="hide-this" onClick={() => setHanbokHidden(true)}>{t("hanbok.map.hide")}</button></div><button className="card-cta" onClick={() => go("T-60")}>{t("hanbok.map.rental")}</button></div>}
    <button className="route-fab" onClick={() => go(routeFab.to)}><Icon name="route" size={18} /> {routeFab.label}</button>
    {SHOW_PROTOTYPE && state !== "gps" && <button className="simulate" onClick={() => go("T-13")}>Simulate arrival</button>}
    {(state === "arrival" || screen === "T-13") && <div className="arrival-toast" onClick={toastOpen ? dismissToast : undefined}><Icon name="location" /><span>{t.rich("map.arrived", { name: <strong>{arrived ? placeName(arrived, lang) : "Geunjeongjeon"}</strong> })}</span><button onClick={(e) => { e.stopPropagation(); play(); }}>{t("map.playGuide")} <Icon name="play" size={14} /></button></div>}
  </div>;
}
