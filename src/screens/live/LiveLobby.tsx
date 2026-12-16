import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { QrScanner } from "@/components/ui/QrScanner";
import { useApp } from "@/context/AppContext";
import { useT, type MessageKey } from "@/i18n";
import { USE_MOCK, fetchToursToday } from "@/lib/api";
import { useLanguage } from "@/lib/language";
import { parseScannedSession, type TourRow } from "@/lib/liveProtocol";
import { isInLive, joinLive, startDemo, useLive } from "@/lib/liveStore";
import { SHOW_PROTOTYPE } from "@/lib/prototype";
import "@/styles/connect.css";

// 시안(서버 연결 전)에서 보여 주는 예시 일정
const SAMPLE = (live: boolean): TourRow[] => [
  { time: "10:00", title: "Morning Palace Tour", guideName: "Guide Park", status: "ended", sessionCode: null },
  { time: "11:00", title: "Royal Court Highlights", guideName: "Guide Lee", status: "ended", sessionCode: null },
  { time: "13:00", title: "Afternoon Palace Tour", guideName: "Guide Kim", status: live ? "live" : "ended", sessionCode: null },
  { time: "14:00", title: "Throne Hall & Gardens", guideName: "Guide Choi", status: "upcoming", sessionCode: null },
  { time: "15:00", title: "Palace Walk", guideName: "Guide Han", status: "upcoming", sessionCode: null },
  { time: "16:00", title: "Sunset Palace Tour", guideName: "Guide Park", status: "upcoming", sessionCode: null },
];
const LABEL: Record<string, MessageKey> = { ended: "live.lobby.ended", live: "live.lobby.liveNow", upcoming: "live.lobby.upcoming" };

export function LiveLobby() {
  const { sessionLive, openTour, setOpenTour, go, jump } = useApp();
  const lang = useLanguage();
  const t = useT();
  const live = useLive();
  const [tours, setTours] = useState<TourRow[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [scanning, setScanning] = useState(false); // 화면 안 QR 스캐너를 열었는지
  const [code, setCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState("");

  useEffect(() => {
    let off = false;
    fetchToursToday().then((r) => { if (!off) setTours(r); }).catch(() => { if (!off) setLoadFailed(true); });
    return () => { off = true; };
  }, []);

  // 일정 목록: 서버가 연결되면 진짜 일정, 아니면 시안 예시
  const rows = tours ?? (USE_MOCK ? SAMPLE(sessionLive) : []);

  async function join(rawCode: string) {
    setJoining(true);
    setJoinError("");
    const result = await joinLive(rawCode, lang);
    setJoining(false);
    if (result === "ok") jump("T-31");
    else if (result === "ended") go("T-32");
    else setJoinError(t(result === "not_found" ? "live.err.notFoundCode" : result === "rate_limit" ? "live.err.rateLimit" : "live.err.server"));
  }

  // QR 을 읽으면 스캐너를 닫고 바로 입장, 세션 QR 이 아니면 안내
  function onScanned(text: string) {
    setScanning(false);
    const scanned = parseScannedSession(text);
    if (scanned) { setCode(scanned); join(scanned); }
    else { setShowCode(true); setJoinError(t("live.scan.invalid")); }
  }

  return <div className="screen-pad">{scanning && <QrScanner onResult={onScanned} onClose={() => setScanning(false)} />}<div className="live-hero"><Icon name="tour" size={38} /><h1>{t("live.lobby.title")}</h1><p>{t("live.lobby.intro")}</p></div>
    {isInLive(live) && <Button onClick={() => jump("T-31")}><Icon name="tour" /> {t("live.lobby.rejoin")}{live.code ? ` (${live.code})` : ""}</Button>}
    <h2 className="section-title">{t("live.lobby.today")}</h2><div className="schedule">
      {!USE_MOCK && tours === null && !loadFailed && <p className="lobby-note" role="status">{t("live.lobby.loading")}</p>}
      {loadFailed && <p className="lobby-note" role="alert">{t("live.lobby.loadFail")}</p>}
      {tours !== null && tours.length === 0 && <p className="lobby-note">{t("live.lobby.none")}</p>}
      {rows.map((row, i) => <div className="schedule-row" key={`${row.time}-${i}`}>
        <div className="schedule-main"><strong>{row.time}</strong><span><b>{row.title}</b><small>{t("live.lobby.koreanTour")}{row.guideName ? ` · ${row.guideName}` : ""}</small></span><em className={row.status === "live" ? "live" : ""}>{LABEL[row.status] ? t(LABEL[row.status]) : row.status}</em></div>
        {row.status === "live" && (row.sessionCode || SHOW_PROTOTYPE) && <button className="row-action primary" disabled={joining} onClick={() => (row.sessionCode ? join(row.sessionCode) : (startDemo(), jump("T-31")))}>{t("live.lobby.join")}</button>}
        {row.status === "upcoming" && <button className="row-action" onClick={() => setOpenTour(openTour === i ? null : i)}>{t("live.lobby.view")}</button>}
        {row.status === "ended" && <button className="row-action" disabled>{t("live.lobby.ended")}</button>}
        {openTour === i && <p className="tour-detail">{row.guideName ? t("live.lobby.detailGuide", { time: row.time, guide: row.guideName, button: t("live.lobby.join") }) : t("live.lobby.detail", { time: row.time, button: t("live.lobby.join") })}</p>}
      </div>)}
    </div>
    <div className="lobby-actions"><Button onClick={() => { setJoinError(""); setScanning(true); }}><Icon name="camera" /> {t("live.lobby.scan")}</Button>
      <button className="text-button" onClick={() => setShowCode(!showCode)}>{t("live.lobby.enterCode")}</button>
      {showCode && <div className="code-entry"><p>{t("live.lobby.scanHelp")}</p>
        <div className="code-row"><input value={code} maxLength={12} placeholder="GB-1042" aria-label={t("live.lobby.codeLabel")} onChange={(e) => { setCode(e.target.value); setJoinError(""); }} /><button disabled={!code.trim() || joining} onClick={() => join(code)}>{joining ? t("live.lobby.joining") : t("live.lobby.joinShort")}</button></div>
        {joinError && <p className="field-error" role="alert">{joinError}</p>}</div>}
      {SHOW_PROTOTYPE && <Button secondary onClick={() => { startDemo(); jump("T-31"); }}>{t("live.lobby.demo")}</Button>}<p className="availability-note">{t("live.lobby.availability")}</p></div>
  </div>;
}
