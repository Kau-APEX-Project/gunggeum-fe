import { acknowledgeComparisonPaint } from "@/components/dev/CameraComparePanel";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import "@/styles/camera.css";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Photo } from "@/components/ui/Photo";
import { useApp } from "@/context/AppContext";
import { usePlaces, type Place } from "@/data/places";
import { useT, type TFunction } from "@/i18n";
import { cameraErrorKey } from "@/i18n/errors";
import { categoryLabel, placeName } from "@/i18n/labels";
import { assetUrl } from "@/lib/assets";
import { useCard } from "@/lib/cards";
import { LOW_SCORE_WARNING, SINGLE_RESULT_MIN } from "@/lib/cameraConfig";
import { useLanguage, type Lang } from "@/lib/language";
import {
  chooseCandidate,
  enterCamera,
  isSetupError,
  leaveCamera,
  resetScan,
  setOpenBuildingHandler,
  submitPhoto,
  useCameraState,
} from "@/lib/cameraStore";
import type { CameraCandidate } from "@/camera/connect-example.mjs";

const percent = (score: number) => `${Math.round(score * 100)}%`;

const MAX_ZOOM = 4; // 두 손가락으로 키울 수 있는 최대 배율 (1 = 확대 안 함)

// name: 선택한 언어의 이름 / en: 서버에 보낼 질문에 쓰는 영어 이름
function describe(c: CameraCandidate, places: Place[], lang: Lang, t: TFunction) {
  const serial = c.card_id ? Number(c.card_id.replace(/^b-/, "")) : NaN;
  const place = places.find((p) => p.serial === serial);
  return { name: place ? placeName(place, lang) : c.name_ko, en: place?.en ?? c.name_ko, ko: c.name_ko, type: place ? categoryLabel(place.category, t) : "" };
}

// 인식 결과의 큰 사진. 서버 카드(b-<번호>)의 사진을 쓰고, 카드·사진이 없거나 불러오지 못하면 사진 자리 표시를 보여 줌
function CandidatePhoto({ cardId, name }: { cardId?: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  const { card } = useCard(cardId ?? null);
  const src = card?.photo && !failed ? assetUrl(card.photo) : null;
  return src ? <img className="photo-box cand-img" src={src} alt="" decoding="async" onError={() => setFailed(true)} /> : <Photo label={name} />;
}

// 세 화면이 같은 컴포넌트를 사용
// (화면이 서로 바뀌어도 이 컴포넌트는 유지되고 T-20~T-22 를 완전히 나갈 때만 정리됨)
export function Camera({ result }: { result?: "high" | "low" }) {
  const { go, goToPlace, ask } = useApp();
  const { places } = usePlaces();
  const cam = useCameraState();
  const comparing = new URLSearchParams(location.search).get("cameraCompare") === "1";
  const t = useT();
  const lang = useLanguage();
  const [noMatch, setNoMatch] = useState(false); // 맞는 게 없어요 안내를 펼친 상태

  const pick = useRef(goToPlace);
  pick.current = goToPlace;
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  // 화면 안 후면 카메라 미리보기: "on" 이면 셔터가 미리보기 화면을 캡처, "denied"·"failed" 면 예전처럼 기기 카메라 앱을 엶
  const videoRef = useRef<HTMLVideoElement>(null);
  const [live, setLive] = useState<"starting" | "on" | "denied" | "failed">("starting");
  const shooting = !result && !comparing; // T-20 촬영 화면 (측정 화면 ?cameraCompare=1 에서는 미리보기를 켜지 않음)
  // 두 손가락 확대: 브라우저 화면이 아니라 카메라 영상만 키움 (배율은 영상을 가운데 기준으로 키우는 방식)
  const screenRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1);
  const changeZoom = (z: number) => { zoomRef.current = z; setZoom(z); };

  // 카메라 화면에 들어오면 인식기를 준비하고 나가면 정리
  useEffect(() => {
    setOpenBuildingHandler(({ poiId }) => pick.current(poiId)); // 후보를 누르면 건물 상세로
    enterCamera();
    return () => {
      setOpenBuildingHandler(null);
      leaveCamera();
    };
  }, []);

  // T-20 에 있는 동안 후면 카메라 미리보기를 켜고, 결과 화면으로 가거나 나가면 끔
  useEffect(() => {
    if (!shooting) return;
    let stream: MediaStream | null = null;
    let cancelled = false;
    setLive("starting");
    changeZoom(1);
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) { setLive("failed"); return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
        const video = videoRef.current;
        if (cancelled || !video) { stream.getTracks().forEach((tr) => tr.stop()); return; }
        video.srcObject = stream;
        await video.play().catch(() => {});
        if (!cancelled) setLive("on");
      } catch (e) {
        if (cancelled) return;
        const name = e instanceof DOMException ? e.name : "";
        setLive(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "failed");
      }
    })();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((tr) => tr.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, [shooting]);

  // 촬영 화면에서 두 손가락을 벌리면 카메라 영상만 확대하고, 브라우저 자체 확대는 막음
  useEffect(() => {
    const el = screenRef.current;
    if (!shooting || !el) return;
    let startDist = 0;
    let startZoom = 1;
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      e.preventDefault();
      startDist = dist(e.touches) || 1;
      startZoom = zoomRef.current;
    };
    const onMove = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !startDist) return;
      e.preventDefault();
      changeZoom(Math.min(MAX_ZOOM, Math.max(1, startZoom * (dist(e.touches) / startDist))));
    };
    const onEnd = (e: TouchEvent) => { if (e.touches.length < 2) startDist = 0; };
    const stopGesture = (e: Event) => e.preventDefault(); // 사파리의 화면 확대 제스처
    el.addEventListener("touchstart", onStart, { passive: false });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    const gestures = ["gesturestart", "gesturechange", "gestureend"];
    gestures.forEach((n) => el.addEventListener(n, stopGesture));
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
      gestures.forEach((n) => el.removeEventListener(n, stopGesture));
    };
  }, [shooting]);

  // 셔터: 미리보기가 켜져 있으면 지금 화면을 사진으로 캡처, 아니면 기기 카메라 앱을 엶
  const shoot = () => {
    const video = videoRef.current;
    if (live !== "on" || !video || !video.videoWidth) { cameraInput.current?.click(); return; }
    // 확대한 만큼 영상 가운데를 잘라 사진으로 만듦 (확대 안 했으면 전체 화면 그대로)
    const z = zoomRef.current;
    const vw = video.videoWidth, vh = video.videoHeight;
    const sw = vw / z, sh = vh / z;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(sw);
    canvas.height = Math.round(sh);
    canvas.getContext("2d")?.drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) { cameraInput.current?.click(); return; }
      submitPhoto(new File([blob], `camera-${Date.now()}.jpg`, { type: "image/jpeg" }));
    }, "image/jpeg", 0.92);
  };

  // 새 결과가 오면 T-20 > T-21(92% 이상) 또는 T-22 로 이동
  const top = cam.candidates[0];
  useEffect(() => {
    setNoMatch(false);
    if (top && (!result || comparing)) go(top.score >= SINGLE_RESULT_MIN ? "T-21" : "T-22");
  }, [cam.candidates]);

  useEffect(() => {
    if (comparing && top && result === (top.score >= SINGLE_RESULT_MIN ? 'high' : 'low')) acknowledgeComparisonPaint();
  }, [result, cam.candidates]);

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // 같은 사진을 다시 골라도 동작하도록
    if (file) submitPhoto(file);
  };
  const retake = () => {
    resetScan();
    setNoMatch(false);
    go("T-20");
  };

  const photoBg = cam.photoUrl ? <><img className="cam-photo" src={cam.photoUrl} alt="" /><div className="cam-dim" /></> : null;
  const topBar = <div className="camera-top"><button onClick={() => go("T-10")} aria-label={t("common.close")}><Icon name="close" /></button><i /></div>;

  // ---------- T-20: 촬영 ----------
  if (!result) {
    const preparing = cam.phase === "preparing";
    const status = cam.errorCode
      ? t(cameraErrorKey(cam.errorCode))
      : live === "denied" && !cam.busy
        ? t("camera.denied.required")
        : cam.busy
        ? preparing ? t("camera.status.setup") : t("camera.status.recognizing")
        : preparing ? t("camera.status.ready") : t("camera.status.prompt");
    return <div ref={screenRef} className="camera-screen cam-live cam-shoot">
      {shooting && <video ref={videoRef} className="cam-video" style={{ transform: `scale(${zoom})` }} playsInline muted autoPlay aria-hidden="true" />}
      {photoBg}{topBar}
      <div className="viewfinder"><span /><span /><span /><span /><p>{t("camera.viewfinder")}</p></div>
      {zoom > 1.01 && <button className="cam-zoom" onClick={() => changeZoom(1)}>{zoom.toFixed(1)}×</button>}
      <p className="cam-status" role="status">{status}</p>
      {cam.errorCode && isSetupError(cam.errorCode) && <button className="cam-retry" onClick={() => enterCamera()}>{t("common.tryAgain")}</button>}
      <button className="cam-gallery" disabled={cam.busy} onClick={() => galleryInput.current?.click()} aria-label={t("camera.gallery")}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8.5" cy="9" r="1.6" /><path d="M21 16l-5-5-8 9" /></svg>
      </button>
      <button className="shutter" disabled={cam.busy} onClick={shoot} aria-label={t("camera.shutter")}><span /></button>
      <input ref={cameraInput} className="cam-input" type="file" accept="image/*" capture="environment" onChange={onFile} tabIndex={-1} />
      <input ref={galleryInput} className="cam-input" type="file" accept="image/*" onChange={onFile} tabIndex={-1} />
    </div>;
  }

  // ---------- 결과 화면인데 결과가 없을 때 (시안 목록에서 바로 열었거나, 상세에서 뒤로 왔을 때) ----------
  if (!top) {
    return <div className="camera-screen cam-live">
      {topBar}
      <div className="scan-sheet low"><div className="sheet-handle" />
        <h2 className="cam-h">{t("camera.empty.title")}</h2>
        <p className="cam-sub">{t("camera.empty.body")}</p>
        <div className="two-buttons"><Button onClick={() => go("T-20")}><Icon name="camera" /> {t("camera.takePhoto")}</Button><Button secondary onClick={() => go("T-11")}>{t("camera.searchList")}</Button></div>
      </div>
    </div>;
  }

  // "맞는 게 없어요": 다시 찍기 또는 전각 목록으로
  const noMatchPanel = <>
    <h2 className="cam-h">{t("camera.noMatch.title")}</h2>
    <p className="cam-sub">{t("camera.noMatch.body", { count: 60 })}</p>
    <div className="two-buttons"><Button onClick={retake}><Icon name="camera" /> {t("camera.retake")}</Button><Button secondary onClick={() => go("T-11")}>{t("camera.searchList")}</Button></div>
    <button className="text-button cam-link" onClick={() => setNoMatch(false)}>{t("camera.backResults")}</button>
  </>;
  const topInfo = describe(top, places, lang, t);
  const others = cam.candidates.slice(1);
  const smallCards = others.map((c) => {
    const info = describe(c, places, lang, t);
    return <button key={c.class_index} className="cam-small" onClick={() => chooseCandidate(c)}><strong>{info.name}</strong><small>{info.ko} · {percent(c.score)}</small></button>;
  });
  const errorLine = cam.errorCode ? <p className="cam-warning" role="alert">{t(cameraErrorKey(cam.errorCode))}</p> : null;

  // T-21 에서 "Not this building?" 을 누르면: 높은 점수도 틀릴 수 있으므로 나머지 후보와 재촬영·목록 선택을 함께 보여줌
  const otherPanel = <>
    <h2 className="cam-h">{t("camera.notThis")}</h2>
    <p className="cam-sub">{t("camera.other.body")}</p>
    <div className="cam-small-row" style={{ marginBottom: 12 }}>{smallCards}</div>
    <div className="two-buttons"><Button onClick={retake}><Icon name="camera" /> {t("camera.retake")}</Button><Button secondary onClick={() => go("T-11")}>{t("camera.searchList")}</Button></div>
    <button className="text-button cam-link" onClick={() => setNoMatch(false)}>{t("camera.backResult")}</button>
  </>;

  // ---------- T-21: 1순위 점수가 92% 이상 > 1개만 ----------
  if (result === "high") {
    return <div className="camera-screen cam-live">
      {photoBg}{topBar}
      <div className="scan-sheet"><div className="sheet-handle" />
        {noMatch ? otherPanel : <>
          <div className="match-row"><CandidatePhoto cardId={top.card_id} name={topInfo.name} /><div><span className="match">{t("camera.bestMatch", { score: percent(top.score) })}</span><h2>{t("camera.thisIs")}<br />{topInfo.name}</h2></div></div>
          <p className="cam-note">{t("camera.noteSingle")}</p>
          {errorLine}
          <div className="two-buttons">
            <Button onClick={() => chooseCandidate(top)}><Icon name="play" /> {t("map.playGuide")}</Button>
            <Button secondary onClick={() => { ask(`Tell me about ${topInfo.en}`); }}>{t("camera.ask")}</Button>
          </div>
          <button className="text-button cam-link" onClick={() => setNoMatch(true)}>{t("camera.notThis")}</button>
        </>}
      </div>
    </div>;
  }

  // ---------- T-22: 1순위 크게 + 나머지 2개 작게 (70% 미만이면 경고) ----------
  const lowScore = top.score < LOW_SCORE_WARNING;
  return <div className="camera-screen cam-live">
    {photoBg}{topBar}
    <div className="scan-sheet low"><div className="sheet-handle" />
      {noMatch ? noMatchPanel : <>
        <h2 className="cam-h">{t("camera.which")}</h2>
        {lowScore
          ? <p className="cam-warning" role="alert">{t("camera.unsure")}</p>
          : <p className="cam-sub">{t("camera.few")}</p>}
        {errorLine}
        <button className="cam-top-card" onClick={() => chooseCandidate(top)}>
          <CandidatePhoto cardId={top.card_id} name={topInfo.name} />
          <span className="cam-card-text"><strong>{topInfo.name}</strong><small>{topInfo.ko}{topInfo.type ? ` · ${topInfo.type}` : ""}</small></span>
          <b className="cam-score">{percent(top.score)}</b>
        </button>
        <div className="cam-small-row">{smallCards}</div>
        <p className="cam-note">{t("camera.noteMulti")}</p>
        <button className="text-button cam-link" onClick={() => setNoMatch(true)}>{t("camera.none")}</button>
      </>}
    </div>
  </div>;
}
