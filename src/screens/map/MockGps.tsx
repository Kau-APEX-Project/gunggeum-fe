import { useEffect, useRef, useState } from "react";
import type * as maplibre from "maplibre-gl";
import { setMockGps, setMockPosition, setMockVelocity, useVisit } from "@/lib/visitStore";

// 모의 GPS 조종판 (모의 GPS 를 켰거나 개발 모드일 때 지도 위에 보임)
//   Set here: 지도 가운데(+) 를 내 위치로 / 조이스틱·방향키(WASD): 걷기 / Fast: 빠르게
//   위쪽 손잡이(⋮⋮)를 끌면 조종판을 옮김 (위치는 기기에 기억)
const WALK = 8, FAST = 30; // m/s (모의 판정은 속도 검사를 하지 않음)
const PAD = 96, KNOB = 38, R = (PAD - KNOB) / 2;
const POS_KEY = "gunggeum.mockGpsPanel";
function readPanelPos(): { x: number; y: number } | null {
  try { return JSON.parse(localStorage.getItem(POS_KEY) ?? "null"); } catch { return null; }
}
const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
};

export function MockGps({ map }: { map: maplibre.Map }) {
  const visit = useVisit();
  const [fast, setFast] = useState(false);
  const [knob, setKnob] = useState<[number, number]>([0, 0]); // -1~1 (오른쪽, 위)
  const held = useRef(new Set<string>());
  const panel = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(readPanelPos); // 지도 영역 기준 왼쪽 위 (px). 없으면 CSS 기본 자리
  const grab = useRef<{ dx: number; dy: number } | null>(null);
  useEffect(() => { if (pos) try { localStorage.setItem(POS_KEY, JSON.stringify(pos)); } catch { /* 이번 실행에서만 */ } }, [pos]);
  const speed = fast ? FAST : WALK;
  const moving = knob[0] !== 0 || knob[1] !== 0;

  // 조이스틱 위치 > 이동 속도
  useEffect(() => { setMockVelocity(knob[0] * speed, knob[1] * speed); }, [knob, speed]);
  useEffect(() => () => setMockVelocity(0, 0), []);

  // 움직이는 동안 지도가 내 위치를 따라감
  useEffect(() => {
    if (moving && visit.position) map.setCenter([visit.position.lng, visit.position.lat]);
  }, [moving, visit.position, map]);

  // PC: 방향키·WASD
  useEffect(() => {
    if (!visit.mock) return;
    const apply = () => {
      let x = 0, y = 0;
      held.current.forEach((k) => { x += KEYS[k][0]; y += KEYS[k][1]; });
      const len = Math.hypot(x, y) || 1;
      setKnob([x / len, y / len]);
    };
    const down = (e: KeyboardEvent) => {
      if (!KEYS[e.code] || (e.target as HTMLElement)?.closest?.("input,textarea,select")) return;
      e.preventDefault(); held.current.add(e.code); apply();
    };
    const up = (e: KeyboardEvent) => { if (held.current.delete(e.code)) apply(); };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); held.current.clear(); };
  }, [visit.mock]);

  const drag = (e: React.PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    let x = e.clientX - (b.left + PAD / 2), y = (b.top + PAD / 2) - e.clientY;
    const d = Math.hypot(x, y);
    if (d > R) { x = (x / d) * R; y = (y / d) * R; }
    setKnob([x / R, y / R]);
  };
  const setHere = () => { const c = map.getCenter(); setMockPosition(c.lat, c.lng); };

  // 조종판 옮기기: 지도 영역 밖으로는 못 나감
  const move = (e: React.PointerEvent) => {
    const el = panel.current, box = el?.offsetParent as HTMLElement | null;
    if (!el || !box || !grab.current) return;
    const b = box.getBoundingClientRect();
    setPos({
      x: Math.max(0, Math.min(b.width - el.offsetWidth, e.clientX - b.left - grab.current.dx)),
      y: Math.max(0, Math.min(b.height - el.offsetHeight, e.clientY - b.top - grab.current.dy)),
    });
  };
  const handle = {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      const r = panel.current!.getBoundingClientRect();
      grab.current = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => { if (grab.current) move(e); },
    onPointerUp: () => { grab.current = null; },
  };

  return <>
    {visit.mock && <div className="mock-cross" aria-hidden="true">+</div>}
    <div ref={panel} className={`mock-gps${visit.mock ? "" : " off"}`} style={pos ? { left: pos.x, top: pos.y, transform: "none" } : undefined}>
      <div className="mock-head">
        <div className="mock-grip" {...handle} aria-label="Move joystick panel" title="Move">⋮⋮</div>
        <button className={`mock-toggle${visit.mock ? " on" : ""}`} onClick={() => setMockGps(!visit.mock)} aria-pressed={visit.mock}><b />GPS</button>
      </div>
      {visit.mock && <>
        <div className="mock-pad" style={{ width: PAD, height: PAD }}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag(e); }}
          onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e); }}
          onPointerUp={() => setKnob([0, 0])} onPointerCancel={() => setKnob([0, 0])}>
          <span className="n" /><span className="e" /><span className="s" /><span className="w" />
          <i style={{ width: KNOB, height: KNOB, transform: `translate(${knob[0] * R}px, ${-knob[1] * R}px)` }} />
        </div>
        <div className="mock-actions">
          <button onClick={setHere}>Set here</button>
          <button className={fast ? "on" : ""} onClick={() => setFast(!fast)} aria-pressed={fast}>Fast</button>
        </div>
      </>}
    </div>
  </>;
}
