import { useEffect, useRef, useState } from "react";
import "@/styles/connect.css";
import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useApp } from "@/context/AppContext";
import { useT, type MessageKey, type TFunction } from "@/i18n";
import { ApiError, type ApiErrorKind } from "@/lib/apiTypes";
import { getLanguage } from "@/lib/language";
import { setPlan, useNav } from "@/lib/navStore";
import { buildCoursePlan } from "@/lib/routeStore";
import { ensureVisitTracking, getVisit } from "@/lib/visitStore";
import { RouteLoading, useRoutePhotos } from "@/screens/map/RouteLoading";

const MINUTES: Record<string, number> = { "30 min": 30, "60 min": 60, "90+ min": 90 };

// 입력한 시간·관심사를 서버가 읽을 한 문장으로 만듦 (서버가 문장에서 시간(분)과 원하는 것을 읽음)
function buildRequest(time: string, interests: string[]): string {
  const minutes = MINUTES[time] ?? 60;
  const topics = interests.map((t) => t.toLowerCase());
  const likes = topics.length === 0 ? "" : ` I'm interested in ${topics.length === 1 ? topics[0] : `${topics.slice(0, -1).join(", ")} and ${topics[topics.length - 1]}`}.`;
  const lang = getLanguage() === "th" ? " Please answer in Thai." : ""; // 서버는 요청 문장의 언어로 답함
  return `I have ${minutes} minutes.${likes}${lang}`;
}

// 화면에 보이는 이름만 번역하고, 서버에 보내는 값("30 min", "Architecture" …)은 영어 그대로 둠
const TIME_LABEL: Record<string, MessageKey> = { "30 min": "route.time.30", "60 min": "route.time.60", "90+ min": "route.time.90" };
const INTERESTS: [string, MessageKey][] = [["Architecture", "route.interest.architecture"], ["Royal life", "route.interest.royal"], ["Gardens", "route.interest.gardens"], ["History", "route.interest.history"]];

function errorText(kind: ApiErrorKind | undefined, t: TFunction): string {
  switch (kind) {
    case "rate_limit": return t("route.error.rateLimit");
    case "timeout": return t("route.error.timeout");
    default: return t("route.error.generic");
  }
}

export function RouteInput() {
  const { routeTime, setRouteTime, routeInterests, setRouteInterests, go } = useApp();
  const { plan: current } = useNav();
  const t = useT();
  const photos = useRoutePhotos(); // 로딩 화면에 쓸 건물 사진을 이 화면이 열릴 때부터 미리 받아 둠
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const alive = useRef(true);
  useEffect(() => { alive.current = true; void ensureVisitTracking(); return () => { alive.current = false; }; }, []);

  // 서버가 경로를 만드는 데 10~20초가 걸려서 기다리는 화면을 먼저 보여 줌
  async function create() {
    setError("");
    setLoading(true);
    try {
      const v = getVisit().position;
      const plan = await buildCoursePlan(buildRequest(routeTime, routeInterests), v ? [v.lng, v.lat] : null);
      if (!alive.current) return;
      setPlan(plan);
      go("T-15");
    } catch (e) {
      console.warn("[route] 코스를 만들지 못했습니다", e);
      if (!alive.current) return;
      setError(errorText(e instanceof ApiError ? e.kind : "network", t));
      setLoading(false);
    }
  }

  if (loading) {
    return <RouteLoading photos={photos} />;
  }
  return <div className="screen-pad"><ScreenHeader title={t("route.input.title")} /><p className="intro">{t("route.input.intro")}</p>
    {current && current.stops.length > 0 && <button className="current-route" onClick={() => go("T-15")}>
      <span><strong>{t("route.current.title")}</strong><small>{t("route.current.summary", { count: current.stops.length, min: Math.round(current.minutes) })}</small></span>
      <Icon name="chevron" size={18} />
    </button>}
    <section className="form-section"><h2>{t("route.time.question")}</h2><div className="chips">{Object.keys(TIME_LABEL).map((v) => <button key={v} className={routeTime === v ? "selected" : ""} onClick={() => setRouteTime(v)}>{t(TIME_LABEL[v])}</button>)}</div></section>
    <section className="form-section"><h2>{t("route.interest.question")}</h2><p>{t("route.interest.hint")}</p><div className="chips wrap">{INTERESTS.map(([v, label]) => <button key={v} className={routeInterests.includes(v) ? "selected" : ""} onClick={() => setRouteInterests(routeInterests.includes(v) ? routeInterests.filter((x) => x !== v) : [...routeInterests, v])}>{t(label)}</button>)}</div></section>
    <div className="route-sketch"><Icon name="route" size={48} /><span>{t("route.input.sketch")}</span></div>
    {error && <p className="form-notice" role="alert">{error}</p>}
    <div className="bottom-buttons"><Button onClick={create}>{error ? t("common.tryAgain") : t("route.input.create")}</Button></div>
  </div>;
}
