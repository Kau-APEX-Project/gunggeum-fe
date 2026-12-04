import { useEffect } from "react";
import "@/styles/connect.css";
import { MapView } from "@/screens/map/MapView";
import { useApp } from "@/context/AppContext";
import { useT, type TFunction } from "@/i18n";
import { placeName } from "@/i18n/labels";
import { useLanguage } from "@/lib/language";
import { advance, endNavigation, updatePosition, useNav } from "@/lib/navStore";
import { useVisit } from "@/lib/visitStore";

const meterText = (m: number, t: TFunction) => (m >= 1000 ? t("unit.km", { n: (m / 1000).toFixed(1) }) : t("unit.m", { n: Math.max(10, Math.round(m / 10) * 10) }));

// T-16 길 안내. 코스나 한 곳이 정해져 있으면 진짜 경로를, 시안 목록에서 열었으면 예전 예시 문장을 보여 줌
export function Navigation() {
  const { go } = useApp();
  const lang = useLanguage();
  const t = useT();
  const nav = useNav();
  const visit = useVisit();
  const pos = visit.position;

  // 내 위치가 바뀔 때마다 알려 줌 (도착 판정과 경로 다시 계산)
  useEffect(() => { if (pos) updatePosition([pos.lng, pos.lat]); }, [pos?.lat, pos?.lng]);

  const exit = () => { endNavigation(); go("T-10"); };
  const step = nav.steps[nav.idx];
  const real = nav.status !== "idle";

  if (!real) {
    return <div className="navigation-screen"><MapView route /><div className="nav-card"><div className="turn-icon">↑</div><div><strong>Walk 120m to Sajeongjeon</strong><span>Continue straight past the courtyard</span></div></div>
      <div className="nav-bottom"><div><small>NEXT STOP · 2 OF 4</small><strong>Sajeongjeon</strong><span>3 min audio guide</span></div><button onClick={exit}>End</button></div>
    </div>;
  }

  const nameOf = (s: { name: { en: string; th: string } }) => placeName(s.name, lang);
  const fromGate = !nav.single && nav.plan?.fromGate; // 한 곳만 안내할 때는 코스의 출발 안내를 붙이지 않음
  let title = t("nav.finding");
  let sub = fromGate ? t("nav.fromGate") : "";
  if (nav.status === "error") { title = t("nav.error.title"); sub = t("nav.error.body"); }
  else if (nav.status === "finished") { title = t("nav.done.title"); sub = t("nav.done.body"); }
  else if (step && nav.leg) { title = t("nav.walk", { dist: meterText(nav.leg.meters, t), name: nameOf(step) }); sub = [t("nav.about", { n: Math.max(1, Math.round(nav.leg.minutes)) }), ...(fromGate && nav.idx === 0 ? [t("nav.fromGateShort")] : [])].join(" · "); }
  else if (step && nav.status === "active") { title = t("nav.head", { name: nameOf(step) }); sub = t("nav.noPath"); }

  const last = nav.idx === nav.steps.length - 1 && nav.steps.length > 1;
  return <div className="navigation-screen"><MapView route /><div className="nav-card"><div className="turn-icon">↑</div><div><strong>{title}</strong>{sub && <span>{sub}</span>}</div></div>
    <div className="nav-bottom">
      {step && nav.status === "active"
        ? <div><small>{last ? t("nav.final") : t("nav.next", { n: nav.idx + 1, total: nav.steps.length })}</small><strong>{nameOf(step)}</strong><span>{step.stayMin > 0 ? t("route.result.stay", { n: step.stayMin }) : t("nav.walkingGuide")}</span></div>
        : <div><small>{t("nav.route")}</small><strong>{nav.status === "finished" ? t("nav.finished") : "…"}</strong></div>}
      <span style={{ display: "flex", gap: 8 }}>
        {nav.status === "active" && nav.steps.length > 1 && <button onClick={advance}>{t("nav.skip")}</button>}
        <button onClick={exit}>{t("nav.end")}</button>
      </span>
    </div>
  </div>;
}
