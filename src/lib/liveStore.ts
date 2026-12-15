import { useSyncExternalStore } from "react";
import { USE_MOCK, fetchSession, wsBase } from "@/lib/api";
import { ApiError } from "@/lib/apiTypes";
import { getLanguage, onLanguageChange, type Lang } from "@/lib/language";
import { listenUrl, normalizeCode, parseServerMessage, pingMessage, resumeMessage, type LiveLine, type SessionInfo } from "@/lib/liveProtocol";

//   관광객 실시간 자막(T-31)의 연결과 상태를 맡는 곳
//   joinLive > 세션 확인(GET /api/sessions/{code}) > WebSocket(listen) 연결 > 자막·gap·mic·종료 수신
//   끊기면 1, 2, 4, 8초… (최대 15초) 간격으로 다시 연결하고 연결되면 마지막 순번으로 resume 을 보냄
//   들어간 세션과 받은 자막은 탭을 닫으면 사라지는 sessionStorage 에도 두어서, 새로고침·앱 재실행 뒤 restoreLive 로 이어 봄
//   (서버는 자막을 다시 보내 주지 않으므로 받은 자막은 앱이 보관하고, 그사이 놓친 구간은 resume 으로 gap 을 받음)

export type LiveStatus = "idle" | "checking" | "connecting" | "live" | "reconnecting" | "ended" | "failed";
export type LiveItem = ({ kind: "line" } & LiveLine) | { kind: "gap"; fromSeq: number; toSeq: number };
export type LiveSnapshot = {
  mode: "off" | "demo" | "real";       // demo = 시안(가짜 자막), real = 서버 연결
  code: string | null;
  lang: Lang;
  info: SessionInfo | null;
  status: LiveStatus;
  micOn: boolean;
  items: LiveItem[];
  lastSeq: number;
  failReason: "not_found" | "network" | "rate_limit" | null;
};

const INITIAL: LiveSnapshot = { mode: "off", code: null, lang: "en", info: null, status: "idle", micOn: false, items: [], lastSeq: 0, failReason: null };
let snap: LiveSnapshot = INITIAL;
const listeners = new Set<() => void>();
function set(patch: Partial<LiveSnapshot>) { snap = { ...snap, ...patch }; save(); listeners.forEach((l) => l()); }
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
export const useLive = () => useSyncExternalStore(subscribe, () => snap);
export const getLive = () => snap;

const MAX_ITEMS = 500;      // 화면에 쌓아 두는 자막 줄 수 (넘으면 오래된 것부터 버림)
const MAX_ATTEMPTS = 8;     // 연속으로 못 붙으면 포기하고 "Try again" 표시
const PING_MS = 30000;
const backoff = (n: number) => Math.min(1000 * 2 ** (n - 1), 15000);

// ---------- 새로고침해도 이어 보기 (sessionStorage) ----------
const SAVE_KEY = "gg.liveSession";
const SAVE_MAX_AGE = 6 * 60 * 60 * 1000; // 6시간 넘은 기록은 버림 (투어 하나보다 충분히 김)
type Saved = { v: 1; at: number; code: string; lang: Lang; info: SessionInfo | null; items: LiveItem[]; lastSeq: number };
let lastSaved = "";

function save() {
  // 서버에 붙은 세션이고 아직 끝나지 않았을 때만 보관 (시안·종료·나가기는 지움)
  const keep = snap.mode === "real" && snap.code && snap.status !== "ended" && snap.status !== "checking";
  const key = keep ? `${snap.code}|${snap.lastSeq}|${snap.items.length}|${snap.info ? 1 : 0}` : "";
  if (key === lastSaved) return; // 상태 글자만 바뀐 경우 등은 다시 쓰지 않음
  lastSaved = key;
  try {
    if (!keep) { sessionStorage.removeItem(SAVE_KEY); return; }
    const data: Saved = { v: 1, at: Date.now(), code: snap.code!, lang: snap.lang, info: snap.info, items: snap.items, lastSeq: snap.lastSeq };
    sessionStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch { /* 저장 못 해도 이번 실행에서는 동작 */ }
}

function loadSaved(): Saved | null {
  try {
    const raw = sessionStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as Saved;
    if (d?.v !== 1 || typeof d.code !== "string" || !Array.isArray(d.items) || Date.now() - d.at > SAVE_MAX_AGE) { sessionStorage.removeItem(SAVE_KEY); return null; }
    return d;
  } catch { return null; }
}

// ---------- WebSocket ----------
let ws: WebSocket | null = null;
let pingTimer: ReturnType<typeof setInterval> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let attempts = 0;
let connectedOnce = false;
let closedByUs = false;
let onlineHandler: (() => void) | null = null;

function clearTimers() {
  if (pingTimer) clearInterval(pingTimer);
  if (retryTimer) clearTimeout(retryTimer);
  pingTimer = retryTimer = null;
}

function closeSocket() {
  closedByUs = true;
  clearTimers();
  if (ws) { ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null; try { ws.close(); } catch { /* 이미 닫힘 */ } }
  ws = null;
}

function handleMessage(data: unknown) {
  const ev = parseServerMessage(data);
  if (!ev) return;
  if (ev.kind === "line") {
    if (ev.line.seq <= snap.lastSeq) return; // 이미 받은 순번은 무시 (재전송 대비)
    const item: LiveItem = { ...ev.line, kind: "line" };
    set({ items: [...snap.items, item].slice(-MAX_ITEMS), lastSeq: ev.line.seq });
  } else if (ev.kind === "gap") {
    const item: LiveItem = { kind: "gap", fromSeq: ev.fromSeq, toSeq: ev.toSeq };
    set({ items: [...snap.items, item].slice(-MAX_ITEMS), lastSeq: Math.max(snap.lastSeq, ev.toSeq) });
  } else if (ev.kind === "mic") {
    set({ micOn: ev.on });
  } else if (ev.kind === "ended") {
    closeSocket();
    set({ status: "ended" });
  } else if (import.meta.env.DEV) {
    console.info("[live] 처리하지 않은 메시지", ev.type, data);
  }
}

function openSocket() {
  if (!snap.code) return;
  closedByUs = false;
  set({ status: connectedOnce ? "reconnecting" : "connecting" });
  const sock = new WebSocket(listenUrl(wsBase, snap.code, snap.lang));
  ws = sock;
  sock.onopen = () => {
    attempts = 0;
    set({ status: "live", failReason: null });
    if (connectedOnce) sock.send(resumeMessage(snap.lastSeq)); // 재연결: 마지막으로 받은 순번을 알림
    connectedOnce = true;
    pingTimer = setInterval(() => { if (sock.readyState === 1) sock.send(pingMessage()); }, PING_MS);
  };
  sock.onmessage = (e) => handleMessage(e.data);
  sock.onerror = () => { /* 곧 onclose 가 따라옴 */ };
  sock.onclose = () => {
    if (pingTimer) clearInterval(pingTimer);
    pingTimer = null;
    if (closedByUs || ws !== sock || snap.status === "ended") return;
    scheduleRetry();
  };
}

function scheduleRetry() {
  attempts++;
  if (attempts > MAX_ATTEMPTS) { set({ status: "failed", failReason: "network" }); return; }
  set({ status: "reconnecting" });
  retryTimer = setTimeout(async () => {
    retryTimer = null;
    if (snap.mode !== "real" || !snap.code) return;
    try { // 그사이 해설사가 세션을 끝냈는지 확인
      const info = await fetchSession(snap.code);
      if (info?.status === "ended") { set({ status: "ended", info }); return; }
    } catch { /* 서버에 못 닿으면 소켓 재연결로 다시 확인 */ }
    if (snap.mode === "real") openSocket();
  }, backoff(attempts));
}

function retryNow() {
  if (snap.mode !== "real" || !snap.code) return;
  clearTimers();
  attempts = 0;
  closeSocket();
  openSocket();
}

/** 시안(가짜 자막)으로 들어가기: "Join demo session" */
export function startDemo() {
  leaveLive();
  set({ mode: "demo", status: "live" });
}

export type JoinResult = "ok" | "ended" | "not_found" | "rate_limit" | "error";

/** 지금 들어가 있는 세션이 있는지 (Live Tour 탭·로비가 자막 화면으로 바로 돌려보낼 때 씀) */
export const isInLive = (s: LiveSnapshot = snap) => s.mode !== "off";

function watchOnline() {
  if (!onlineHandler) { onlineHandler = () => { if (snap.status === "reconnecting" || snap.status === "failed") retryNow(); }; window.addEventListener("online", onlineHandler); }
}

/** 세션 코드로 입장. 서버가 아직 연결되지 않은(가짜 서버) 상태면 시안으로 들어감 */
export async function joinLive(rawCode: string, lang: Lang): Promise<JoinResult> {
  if (USE_MOCK) { startDemo(); return "ok"; }
  const code = normalizeCode(rawCode);
  // 새로고침 뒤 같은 세션(QR 주소 다시 열기 포함)이면 보관해 둔 자막을 되살려서 이어 봄
  if (pendingRestore) {
    if (pendingRestore.code === code) { const r = await restoreLive(); if (r) return r; }
  }
  // 투어 중에 다른 코드를 넣은 경우: 새 코드가 맞는지 먼저 확인하고, 틀리면 보던 세션을 그대로 둠
  let checked: SessionInfo | null | undefined;
  if (snap.mode === "real" && snap.code && snap.code !== code && snap.status !== "ended" && snap.status !== "failed") {
    try { checked = await fetchSession(code); } catch (e) {
      const kind = e instanceof ApiError ? e.kind : "network";
      if (pendingRestore) void restoreLive(); // 새로고침 직후라 아직 다시 붙기 전이면 보던 세션에 다시 연결
      return kind === "not_found" ? "not_found" : kind === "rate_limit" ? "rate_limit" : "error";
    }
  }
  // 이미 같은 세션·같은 언어로 들어가 있으면 연결과 받은 자막을 그대로 둠 (끊겨 있으면 바로 다시 붙음)
  if (snap.mode === "real" && snap.code === code && snap.lang === lang && snap.status !== "ended") {
    if (snap.status === "failed") retryNow();
    return "ok";
  }
  leaveLive();
  set({ ...INITIAL, mode: "real", code, lang, status: "checking" });
  let info: SessionInfo | null;
  try {
    info = checked !== undefined ? checked : await fetchSession(code);
  } catch (e) {
    const kind = e instanceof ApiError ? e.kind : "network";
    const failReason = kind === "not_found" ? "not_found" : kind === "rate_limit" ? "rate_limit" : "network";
    set({ status: "failed", failReason });
    return failReason === "network" ? "error" : failReason;
  }
  if (snap.code !== code) return "error"; // 기다리는 사이 다른 곳으로 바뀜
  set({ info, micOn: info?.micOn ?? false });
  if (info?.status === "ended") { set({ status: "ended" }); return "ended"; }
  watchOnline();
  attempts = 0;
  connectedOnce = false;
  openSocket();
  return "ok";
}

/** 새로고침 뒤: 보관해 둔 세션이 있으면 (앱이 뜰 때 이미 받은 자막을 화면에 채워 둠) 다시 연결 (resume 으로 놓친 구간을 gap 으로 받음).
 *  보관한 세션이 없거나 그사이 끝났으면 아무것도 안 함 / 지움 */
export async function restoreLive(): Promise<JoinResult | null> {
  const saved = pendingRestore;
  if (!saved || USE_MOCK) return null;
  pendingRestore = null;
  if (snap.lang !== getLanguage()) set({ lang: getLanguage() }); // 그사이 언어를 바꿨으면 새 언어로 연결
  let info: SessionInfo | null;
  try {
    info = await fetchSession(saved.code);
  } catch (e) {
    if (e instanceof ApiError && e.kind === "not_found") { leaveLive(); return "not_found"; }
    info = saved.info; // 서버에 잠깐 못 닿으면 소켓 재연결로 다시 확인
  }
  if (snap.code !== saved.code) return "error";
  if (info?.status === "ended") { leaveLive(); return "ended"; } // 끝난 세션은 다시 띄우지 않음
  set({ info, micOn: info?.micOn ?? false });
  watchOnline();
  attempts = 0;
  connectedOnce = saved.lastSeq > 0; // 받은 자막이 있으면 연결되자마자 resume 을 보냄
  openSocket();
  return "ok";
}

/** 실패 화면의 "Try again" */
export function retryLive() {
  if (snap.mode === "real" && snap.code) void joinLive(snap.code, snap.lang);
}

/** 자막 화면을 나갈 때: 연결을 닫고 모든 상태를 지움 */
export function leaveLive() {
  pendingRestore = null;
  closeSocket();
  if (onlineHandler) { window.removeEventListener("online", onlineHandler); onlineHandler = null; }
  attempts = 0;
  connectedOnce = false;
  set({ ...INITIAL });
}

// 앱이 뜰 때: 새로고침 전에 들어가 있던 세션을 바로 화면 상태로 채움 (자막 화면이 시안 자막을 잠깐 보이지 않게). 연결은 restoreLive 가 함
let pendingRestore: Saved | null = USE_MOCK ? null : loadSaved();
if (pendingRestore) {
  const s = pendingRestore;
  snap = { ...INITIAL, mode: "real", code: s.code, lang: s.lang, info: s.info, items: s.items.slice(-MAX_ITEMS), lastSeq: s.lastSeq, status: "connecting" };
  lastSaved = `${s.code}|${s.lastSeq}|${s.items.length}|${s.info ? 1 : 0}`;
}

// 투어 중에 앱 언어를 바꾸면: 받은 자막은 두고 새 언어로 다시 연결 (Live Tour 탭이 로비를 거치지 않으므로 여기서 처리)
onLanguageChange(() => {
  const next = getLanguage();
  if (snap.mode !== "real" || !snap.code || snap.lang === next || snap.status === "ended" || snap.status === "checking") return;
  set({ lang: next });
  closeSocket();
  attempts = 0;
  connectedOnce = snap.lastSeq > 0; // 받은 자막이 있으면 resume 으로 놓친 구간을 gap 으로 받음
  openSocket();
});
