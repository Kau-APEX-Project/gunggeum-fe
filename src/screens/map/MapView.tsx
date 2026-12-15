import { useEffect, useRef, useState } from "react";
import * as maplibre from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Protocol } from "pmtiles";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { useApp } from "@/context/AppContext";
import { useT } from "@/i18n";
import type { Lang } from "@/i18n/languages";
import { placeName, shortName } from "@/i18n/labels";
import { getLanguage, useLanguage } from "@/lib/language";
import { assetUrl } from "@/lib/assets";
import { isFeatured, usePlaces, type Place } from "@/data/places";
import { useNav } from "@/lib/navStore";
import type { LngLat } from "@/lib/routeStore";
import { useVisit } from "@/lib/visitStore";
import { MockGps } from "@/screens/map/MockGps";

const ml = ((maplibre as any).default ?? maplibre) as typeof maplibre;

const SRC = "gg-places";
// 지도를 움직일 수 있는 범위: 전각이 모여 있는 곳에서 이만큼(도 단위, 약 300~350m) 더 나가면 막힘
const PAN_MARGIN_LNG = 0.0035;
const PAN_MARGIN_LAT = 0.003;
const LABEL_MIN_ZOOM = 16.5;
// 확대할수록 이름표 글자도 커짐(줌 15→11px, 18→14px, 20→18px)
const LABEL_TEXT_SIZE = ["interpolate", ["linear"], ["zoom"], 15, 11, 18, 14, 20, 18] as any; 
const HIDDEN_LAYERS = new Set(["osm-ways-line", "user-pins-circle"]);

let ready = false;
function initMapLibre() {
  if (ready) return;
  ml.setWorkerUrl(workerUrl);                               // 워커 파일 위치 (지도를 만들기 전에 한 번)
  ml.addProtocol("pmtiles", new Protocol().tile as any);    // pmtiles:// 주소를 읽게 함
  ready = true;
}

// 배경 지도의 이름표(palace-places-label): 서버 데이터에는 name(한국어)·name:en·name:th 가 같이 들어 있음
// 앱 언어에 맞는 이름을 _label 로 넣어 두고 이름표가 그것을 읽게 함 (서버의 style.json 과 데이터 파일은 고치지 않음)
const LABEL_LAYER = "palace-places-label";
type LabelData = { sourceId: string; gj: any };
function pickLabel(props: Record<string, unknown>, lang: Lang): string {
  const v = (k: string) => (typeof props[k] === "string" && (props[k] as string).trim() ? (props[k] as string) : undefined);
  return shortName((lang === "en" ? undefined : v(`name:${lang}`)) ?? v("name:en") ?? v("name") ?? "");
}
function withLabels(gj: any, lang: Lang) {
  return { ...gj, features: (gj.features ?? []).map((f: any) => ({ ...f, properties: { ...f.properties, _label: pickLabel(f.properties ?? {}, lang) } })) };
}

async function loadStyle() {
  const base = new URL(assetUrl("servermap/"), window.location.href);
  const abs = (path: string) => new URL(path, base).href;
  const res = await fetch(abs("style.json"));
  if (!res.ok) throw new Error(`style.json 을 못 가져옴 (HTTP ${res.status})`);
  const style = (await res.json()) as any;
  let tilesUrl = "";
  for (const src of Object.values(style.sources) as any[]) {
    if (typeof src.data === "string") src.data = abs(src.data);
    if (typeof src.url === "string" && src.url.startsWith("pmtiles://")) {
      tilesUrl = abs(src.url.slice("pmtiles://".length));
      src.url = "pmtiles://" + tilesUrl;
      src.bounds = [126.958, 37.562, 126.991, 37.5968]; // 파일에는 궁 안쪽 범위만 적혀 있어, 확대하면 궁 밖이 잘림
    }
  }
  style.layers = style.layers.filter((l: any) => !HIDDEN_LAYERS.has(l.id));
  const mask = style.layers.find((l: any) => l.id === "palace-mask-fill");
  if (mask) mask.paint = { ...mask.paint, "fill-opacity": 0.5 };
  let labels: LabelData | null = null;
  const labelLayer = style.layers.find((l: any) => l.id === LABEL_LAYER);
  const labelUrl = labelLayer ? style.sources?.[labelLayer.source]?.data : undefined;
  if (labelLayer && typeof labelUrl === "string") {
    try {
      const r = await fetch(labelUrl);
      if (r.ok) {
        const gj = await r.json();
        labels = { sourceId: labelLayer.source, gj };
        style.sources[labelLayer.source].data = withLabels(gj, getLanguage());
        labelLayer.layout = { ...(labelLayer.layout ?? {}), "text-field": ["get", "_label"], "text-size": LABEL_TEXT_SIZE };
      }
    } catch (err) {
      console.warn("[map] 이름표 데이터를 못 가져와 서버 기본 이름표를 씁니다", err); // 실패해도 지도는 서버 기본 이름표로 계속 보임
    }
  }
  return { style, tilesUrl, labels };
}

async function checkPmtiles(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { headers: { Range: "bytes=0-6" } });
    const reader = res.body?.getReader();
    const first = reader ? (await reader.read()).value : undefined;
    reader?.cancel();
    const magic = first ? new TextDecoder().decode(first.slice(0, 7)) : "";
    if (magic !== "PMTiles") {
      return `배경 지도 파일이 PMTiles 가 아님 (HTTP ${res.status}, 시작: "${magic.replace(/[^\x20-\x7e]/g, "?").slice(0, 12)}") → public/servermap/tiles/palace.pmtiles 가 없거나 깨짐`;
    }
    return null;
  } catch (err) {
    return `배경 지도 파일을 못 읽음: ${String(err)}`;
  }
}

const cssVar = (name: string, fallback: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

// 코스의 출발점 깃발: 깃대 아래쪽 끝이 출발 위치
function makeFlagImage() {
  const w = 40, h = 48;
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const ink = cssVar("--color-ink", "#262626"), red = cssVar("--color-primary", "#BF1F1C");
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  const pole = () => { ctx.beginPath(); ctx.moveTo(4, 45); ctx.lineTo(4, 4); };
  const flag = () => { ctx.beginPath(); ctx.moveTo(4, 5); ctx.lineTo(34, 14); ctx.lineTo(4, 24); ctx.closePath(); };
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 7; pole(); ctx.stroke(); flag(); ctx.stroke(); // 흰 테두리 (지도 위에서 잘 보이게)
  ctx.strokeStyle = ink; ctx.lineWidth = 3; pole(); ctx.stroke();
  ctx.fillStyle = red; flag(); ctx.fill();
  return ctx.getImageData(0, 0, w, h);
}

function makePinImage() {
  const w = 64, h = 80;
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 6, 0, 76);
  g.addColorStop(0, cssVar("--color-green", "#125945"));
  g.addColorStop(1, cssVar("--color-primary", "#BF1F1C"));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(32, 76);
  ctx.bezierCurveTo(14, 56, 8, 44, 8, 30);
  ctx.arc(32, 30, 24, Math.PI, 0, false);
  ctx.bezierCurveTo(56, 44, 50, 56, 32, 76);
  ctx.closePath();
  ctx.fill();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(32, 30, 9, 0, Math.PI * 2);
  ctx.fill();
  return ctx.getImageData(0, 0, w, h);
}

// 핀 우선순위: 숫자가 작을수록 먼저 보임
// 1순위 대표 전각(group이 자기 이름) → 하위 항목, 2순위 전각 → 문 → 나머지
// 축소했을 때 겹치는 핀은 우선순위가 낮은 쪽이 자동으로 숨음
const rank = (p: Place) =>
  (p.group === p.ko ? 0 : 1) * 10000 + (p.category === "hall" ? 0 : p.category === "gate" ? 1 : 2) * 1000 + p.serial;

// 핀 이름표: 앱 언어의 이름에서 괄호 설명을 뗀 것 (그 언어 이름이 없으면 영어)
const toFeature = (p: Place, lang: Lang) => ({
  type: "Feature" as const,
  properties: { id: p.id, label: shortName(placeName(p, lang)), rank: rank(p) },
  geometry: { type: "Point" as const, coordinates: [p.lng, p.lat] },
});

function ensurePlaceLayers(map: maplibre.Map, onPick: (id: string) => void) {
  if (map.getSource(SRC)) return;
  if (!map.hasImage("gg-pin")) map.addImage("gg-pin", makePinImage(), { pixelRatio: 2 });
  map.addSource(SRC, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
  // 이름표(글씨): 확대 16.5 부터. 핀보다 아래 레이어라서 다른 핀과 겹치면 이름표가 양보
  map.addLayer({
    id: "gg-pin-labels", type: "symbol", source: SRC, minzoom: LABEL_MIN_ZOOM,
    layout: {
      "text-field": ["get", "label"], "text-font": ["Regular"], "text-size": LABEL_TEXT_SIZE,
      "text-anchor": "top", "text-offset": [0, 0.7], "text-max-width": 8,
      "symbol-sort-key": ["get", "rank"],
    },
    paint: {
      "text-color": cssVar("--color-ink", "#262626"),
      "text-halo-color": cssVar("--color-bg", "#FBFBFB"),
      "text-halo-width": 1.5,
    },
  } as any);
  // 핀: 맨 위 레이어. 겹치는 핀은 우선순위 낮은 것부터 숨음
  // 축소하면 몇 개만, 확대하면 전부(자기 이름표와는 겹치지 않도록 이름표를 아래로 띄워 둠)
  map.addLayer({
    id: "gg-pins", type: "symbol", source: SRC,
    layout: {
      "icon-image": "gg-pin", "icon-anchor": "bottom", "icon-padding": 2,
      "icon-size": ["interpolate", ["linear"], ["zoom"], 15, 0.5, 17, 0.75, 19, 0.95],
      "symbol-sort-key": ["get", "rank"],
    },
  } as any);
  map.on("click", "gg-pins", (e: any) => {
    const id = e.features?.[0]?.properties?.id;
    if (id) onPick(String(id));
  });
  map.on("mouseenter", "gg-pins", () => { map.getCanvas().style.cursor = "pointer"; });
  map.on("mouseleave", "gg-pins", () => { map.getCanvas().style.cursor = ""; });
  // 내 위치 점(파란 점): 평소 지도에서도 보임. 코스·길 안내 레이어가 생기면 그 위로 다시 올림
  map.addSource(ME_SRC, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
  map.addLayer({ id: ME_LAYER, type: "circle", source: ME_SRC, paint: { "circle-radius": 7, "circle-color": "#1c7ed6", "circle-stroke-color": "#ffffff", "circle-stroke-width": 3 } } as any);
}

const NO_STOPS: never[] = [];
const ROUTE_SRC = "gg-route", STOPS_SRC = "gg-route-stops", ME_SRC = "gg-me", ME_LAYER = "gg-me-dot", START_SRC = "gg-route-start";
const MIN_GAP = 24; // 번호 동그라미끼리 겹치지 않게 벌려 둘 최소 간격(화면 픽셀)

// 가까이 붙은 번호(예: 5번 향원지와 6번 향원정)가 겹치지 않도록, 지금 확대 수준에서 24px 이상 떨어지게 살짝 벌린 위치를 돌려줌
// 확대·축소할 때마다 다시 계산하며, 경로선과 안내 계산에는 원래 위치를 그대로 씀
function spreadPins(map: maplibre.Map, pins: LngLat[]): LngLat[] {
  if (pins.length < 2) return pins;
  const o = pins.map((c) => { const q = map.project(c as [number, number]); return { x: q.x, y: q.y }; });
  for (let round = 0; round < 8; round++) {
    for (let a = 0; a < o.length; a++) for (let b = a + 1; b < o.length; b++) {
      let dx = o[b].x - o[a].x, dy = o[b].y - o[a].y;
      let d = Math.hypot(dx, dy);
      if (d >= MIN_GAP) continue;
      if (d < 0.5) { dx = 1; dy = 0; d = 1; } // 같은 자리면 좌우로 벌림
      const push = (MIN_GAP - d) / 2;
      o[a].x -= (dx / d) * push; o[a].y -= (dy / d) * push;
      o[b].x += (dx / d) * push; o[b].y += (dy / d) * push;
    }
  }
  return o.map((q) => { const l = map.unproject([q.x, q.y]); return [l.lng, l.lat] as LngLat; });
}
const emptyFc = { type: "FeatureCollection", features: [] };

// 길 안내용 레이어: 경로 선 + 곳 번호 + 내 위치 점 (핀보다 위에 그려짐)
// onPickStop: 번호를 눌렀을 때 (코스 결과 화면 T-15 에서 그 곳의 사진·설명을 보여 줌)
function ensureRouteLayers(map: maplibre.Map, onPickStop: (i: number) => void, pinsClickable: () => boolean) {
  if (map.getSource(ROUTE_SRC)) return;
  const primary = cssVar("--color-primary", "#BF1F1C");
  map.addSource(ROUTE_SRC, { type: "geojson", data: emptyFc as any });
  map.addSource(STOPS_SRC, { type: "geojson", data: emptyFc as any });
  map.addSource(START_SRC, { type: "geojson", data: emptyFc as any });
  if (!map.hasImage("gg-flag")) map.addImage("gg-flag", makeFlagImage(), { pixelRatio: 2 });
  map.addLayer({ id: "gg-route-line", type: "line", source: ROUTE_SRC, layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": primary, "line-width": 5, "line-opacity": 0.9 } } as any);
  map.addLayer({
    id: "gg-route-stops", type: "circle", source: STOPS_SRC, filter: ["!", ["get", "end"]],
    paint: {
      "circle-radius": ["case", ["get", "current"], 13, 10],
      "circle-color": ["case", ["get", "current"], primary, cssVar("--color-ink", "#262626")],
      "circle-stroke-color": "#ffffff", "circle-stroke-width": 2,
    },
  } as any);
  map.addLayer({
    id: "gg-route-nums", type: "symbol", source: STOPS_SRC, filter: ["!", ["get", "end"]],
    layout: { "text-field": ["get", "n"], "text-font": ["Regular"], "text-size": 11, "text-allow-overlap": true, "text-ignore-placement": true },
    paint: { "text-color": "#ffffff" },
  } as any);
  // 광화문으로 돌아가는 마지막 곳은 번호 없이 속이 빈 작은 고리로만 표시 (출발 깃발과 번호가 겹치지 않게)
  map.addLayer({
    id: "gg-route-end", type: "circle", source: STOPS_SRC, filter: ["get", "end"],
    paint: {
      "circle-radius": 7, "circle-color": "#ffffff",
      "circle-stroke-color": ["case", ["get", "current"], primary, cssVar("--color-ink", "#262626")], "circle-stroke-width": 3,
    },
  } as any);
  // 출발점 깃발: 번호 동그라미(반지름 10~13px) 위로 띄워 번호를 가리지 않게 함
  map.addLayer({
    id: "gg-route-start", type: "symbol", source: START_SRC,
    layout: { "icon-image": "gg-flag", "icon-anchor": "bottom-left", "icon-offset": [0, -14], "icon-allow-overlap": true, "icon-ignore-placement": true },
  } as any);
  if (map.getLayer(ME_LAYER)) map.moveLayer(ME_LAYER); // 내 위치 점은 경로·번호 위에 그려지게 맨 위로
  // 번호는 작아서 손가락으로 누르기 어려우므로 주변 14px 안에서 가장 가까운 번호를 고름
  const TAP = 14;
  const near = (p: maplibre.Point) => map.queryRenderedFeatures([[p.x - TAP, p.y - TAP], [p.x + TAP, p.y + TAP]], { layers: ["gg-route-stops"] });
  map.on("click", (e) => {
    const hit = near(e.point)[0]?.properties?.i;
    if (hit !== undefined) onPickStop(Number(hit));
  });
  // 커서: 번호 위, 또는 눌러서 건물로 갈 수 있는 핀 위에서 손가락 모양. 핀의 mouseenter 는 처음 들어갈 때 한 번만 불리므로
  // 이 핸들러가 핀 위에서도 같은 판단을 해야 커서가 다시 지워지지 않음
  map.on("mousemove", (e) => {
    const overStop = near(e.point).length > 0;
    const overPin = pinsClickable() && !!map.getLayer("gg-pins") && map.queryRenderedFeatures(e.point, { layers: ["gg-pins"] }).length > 0;
    map.getCanvas().style.cursor = overStop || overPin ? "pointer" : "";
  });
}

type MapViewProps = {
  route?: boolean;                         // true 면 길 안내 선을 그림 (T-16). 아니면 핀만 보이는 일반 지도
  preview?: boolean;                       // true 면 만들어 둔 코스(plan) 전체를 번호와 함께 보여 줌 (T-15). 안내 시작 전이라 route 없이도 그림
  selected?: number | null;                // preview 에서 지금 고른 번호 (0부터)
  onPickStop?: (i: number) => void;        // preview 에서 번호를 눌렀을 때
};

export function MapView({ route = false, preview = false, selected = null, onPickStop }: MapViewProps) {
  const { goToPlace } = useApp();
  const t = useT();
  const nav = useNav();
  const visit = useVisit();
  const lang = useLanguage();
  const labelsRef = useRef<LabelData | null>(null);
  const fitKey = useRef("");
  const pickRef = useRef(goToPlace);
  // 코스 미리보기에서는 번호 위에 겹친 건물 핀을 눌러도 건물 화면으로 넘어가지 않게 함
  const previewRef = useRef(preview);
  previewRef.current = preview;
  pickRef.current = preview ? () => {} : goToPlace;
  const pickStopRef = useRef(onPickStop);
  pickStopRef.current = onPickStop;
  const showRoute = route || preview;
  // 지도에 번호로 그릴 곳: 미리보기는 코스 전체, 길 안내는 안내 중인 순서
  const stops = preview ? (nav.plan?.stops ?? NO_STOPS) : nav.steps;
  // 코스 출발점: 코스 미리보기는 늘 표시, 길 안내는 코스 전체 안내일 때만 (한 곳만 안내할 때는 출발점이 없음)
  const startPos = preview || !nav.single ? nav.plan?.start : undefined;
  // 길 안내의 마지막 곳은 광화문 복귀(코스 곳 수보다 하나 많음). 번호를 붙이지 않음
  const hasReturn = !preview && !nav.single && !!nav.plan && stops.length === nav.plan.stops.length + 1;

  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibre.Map | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [zoomTick, setZoomTick] = useState(0); // 확대·축소할 때 번호 위치를 다시 계산하려고 올림
  const [notes, setNotes] = useState<string[]>([]); // 개발 중에만 화면에 보이는 오류 메모
  const addNote = (msg: string) => setNotes((n) => (n.includes(msg) || n.length >= 3 ? n : [...n, msg]));
  const { places } = usePlaces();

  useEffect(() => {
    let cancelled = false;
    let map: maplibre.Map | null = null;
    (async () => {
      try {
        initMapLibre();
        const { style, tilesUrl, labels } = await loadStyle();
        labelsRef.current = labels;
        if (cancelled || !box.current) return;
        if (import.meta.env.DEV && tilesUrl) checkPmtiles(tilesUrl).then((m) => m && !cancelled && addNote(m));
        map = new ml.Map({
          container: box.current,
          style,
          center: style.center,
          zoom: style.zoom ?? 16,
          maxZoom: 20,
          attributionControl: { compact: true },
          // 지도 글씨는 서버 글꼴 없이 기기의 한글 글꼴
          localIdeographFontFamily: "'Malgun Gothic','Apple SD Gothic Neo','Noto Sans KR',sans-serif",
        });
        const patchGlyphs = () => {
          try { (map as any).style.glyphManager._doesCharSupportLocalGlyph = () => true; } catch { /* 무시 */ }
        };
        patchGlyphs();
        map.on("style.load", patchGlyphs);
        mapRef.current = map;
        map.on("load", () => setStatus("ready"));
        map.on("error", (e: any) => {
          const msg = e?.error?.message ?? String(e);
          console.warn("[map]", msg);
          if (import.meta.env.DEV) addNote(msg.slice(0, 140));
        });
      } catch (err: any) {
        console.error("[map]", err);
        addNote(String(err?.message ?? err));
        if (!cancelled) setStatus("error");
      }
    })();
    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
    };
  }, []);

  // 핀 레이어 만들기 + 장소 데이터 넣기
  useEffect(() => {
    const map = mapRef.current;
    if (status !== "ready" || !map) return;
    ensurePlaceLayers(map, (id) => pickRef.current(id));
    const shown = places.filter(isFeatured);
    // 지도를 끌다 궁 밖으로 멀리 나가 길을 잃지 않도록, 전각이 있는 범위에서 조금만 더 벗어나게 함
    if (shown.length > 0 && !previewRef.current) {
      const lngs = shown.map((p) => p.lng), lats = shown.map((p) => p.lat);
      map.setMaxBounds([[Math.min(...lngs) - PAN_MARGIN_LNG, Math.min(...lats) - PAN_MARGIN_LAT], [Math.max(...lngs) + PAN_MARGIN_LNG, Math.max(...lats) + PAN_MARGIN_LAT]]);
    }
    (map.getSource(SRC) as maplibre.GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: shown.map((p) => toFeature(p, lang)),
    } as any);
  }, [status, places, lang]);

  // 언어를 바꾸면 배경 이름표도 그 언어로 다시 그림
  useEffect(() => {
    const map = mapRef.current;
    const labels = labelsRef.current;
    if (status !== "ready" || !map || !labels) return;
    (map.getSource(labels.sourceId) as maplibre.GeoJSONSource | undefined)?.setData(withLabels(labels.gj, lang));
  }, [status, lang]);

  // 경로 선·곳 번호·내 위치 데이터 넣기
  useEffect(() => {
    const map = mapRef.current;
    if (!showRoute || status !== "ready" || !map) return;
    ensureRouteLayers(map, (i) => pickStopRef.current?.(i), () => !previewRef.current);
    const src = (id: string) => map.getSource(id) as maplibre.GeoJSONSource | undefined;
    // 선: 미리보기는 코스 전체(곳과 곳 사이 걷는 길을 이어 붙임), 길 안내는 지금 가는 곳까지
    const line: LngLat[] | null = preview
      ? (nav.plan?.stops ?? []).flatMap((s) => s.coords)
      : nav.leg?.coords ?? null;
    src(ROUTE_SRC)?.setData(line && line.length > 1 ? { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: line } } as any : emptyFc as any);
    const spot = spreadPins(map, stops.map((s) => s.pin));
    src(STOPS_SRC)?.setData({
      type: "FeatureCollection",
      features: stops.map((s, i) => ({
        type: "Feature",
        properties: { i, n: String(i + 1), end: hasReturn && i === stops.length - 1, current: preview ? i === selected : i === nav.idx },
        geometry: { type: "Point", coordinates: spot[i] },
      })),
    } as any);
    src(START_SRC)?.setData(startPos ? { type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: startPos } }] } as any : emptyFc as any);
  }, [showRoute, preview, status, nav.leg, stops, nav.idx, selected, startPos, hasReturn, zoomTick]);

  // 내 위치 점: 코스·길 안내가 아닌 평소 지도에서도 보임
  useEffect(() => {
    const map = mapRef.current;
    if (status !== "ready" || !map) return;
    const p = visit.position;
    (map.getSource(ME_SRC) as maplibre.GeoJSONSource | undefined)?.setData(p ? { type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [p.lng, p.lat] } }] } as any : emptyFc as any);
  }, [status, visit.position]);

  // 확대·축소가 끝나면 가까운 번호를 다시 벌림
  useEffect(() => {
    const map = mapRef.current;
    if (!showRoute || status !== "ready" || !map) return;
    const bump = () => setZoomTick((n) => n + 1);
    map.on("zoomend", bump);
    return () => { map.off("zoomend", bump); };
  }, [showRoute, status]);

  // 안내를 시작할 때 코스 전체가 보이게 한 번 맞춤
  useEffect(() => {
    const map = mapRef.current;
    if (!showRoute || status !== "ready" || !map || stops.length === 0) return;
    const key = stops.map((s) => s.id).join(",");
    if (fitKey.current === key) return;
    fitKey.current = key;
    const pts = [...stops.map((s) => s.pin), ...(startPos ? [startPos] : [])];
    const b = new ml.LngLatBounds(pts[0], pts[0]);
    pts.forEach((p) => b.extend(p));
    // 길 안내는 위아래에 안내 카드가 있어 여백이 크고, 미리보기는 지도만 보이므로 여백이 작음
    // 미리보기는 아래쪽 여백을 더 두어 출발점이 저작권 표시에 가려지지 않게 함 (깃발이 위로 솟아 위쪽도 넉넉히)
    map.fitBounds(b, { padding: preview ? { top: 44, bottom: 40, left: 34, right: 34 } : { top: 130, bottom: 150, left: 40, right: 40 }, maxZoom: 18, duration: preview ? 0 : 600 });
  }, [showRoute, preview, status, stops, startPos]);

  return <div style={{ position: "absolute", inset: 0, zIndex: 0, background: "var(--color-map)" }}>
    <div ref={box} style={{ position: "absolute", inset: 0 }} />
    {status !== "ready" && <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 12, color: "var(--color-ink)", pointerEvents: "none" }}>
      {status === "error" ? t("map.unavailable") : t("map.loading")}
    </div>}
    {visit.mock && !preview && status === "ready" && mapRef.current && <MockGps map={mapRef.current} />}
    {import.meta.env.DEV && notes.length > 0 && <div style={{ position: "absolute", top: 72, left: 6, right: 96, zIndex: 2, background: "rgba(255,255,255,.93)", color: "#b00020", fontSize: 10, lineHeight: 1.35, padding: "4px 6px", borderRadius: 6, pointerEvents: "none", whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
      {notes.join("\n")}
    </div>}
  </div>;
}
