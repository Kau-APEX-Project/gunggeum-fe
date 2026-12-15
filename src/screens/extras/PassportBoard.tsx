import "@/styles/passport.css";
import { PASSPORT_PLACES, PASSPORT_ROAD } from "@/data/passport";

// 도장판 그림. 길과 꾸밈은 고정이고, 원 안 사진과 이름과 방문 여부만 바뀜
export type BoardItem = { id: string; name: string; photo?: string; visited: boolean };

const W = 340, H = 400;

// 중간 점들을 지나는 부드러운 곡선 (Catmull-Rom 을 Bezier 로 바꿈)
function roadPath(i: number): string {
  const a = PASSPORT_PLACES[i], b = PASSPORT_PLACES[i + 1];
  const P: [number, number][] = [[a.x, a.y], ...PASSPORT_ROAD[i], [b.x, b.y]];
  const t = 1 / 6;
  let d = `M${P[0][0]} ${P[0][1]}`;
  for (let j = 0; j < P.length - 1; j++) {
    const p0 = P[Math.max(j - 1, 0)], p1 = P[j], p2 = P[j + 1], p3 = P[Math.min(j + 2, P.length - 1)];
    d += ` C${p1[0] + (p2[0] - p0[0]) * t} ${p1[1] + (p2[1] - p0[1]) * t} ${p2[0] - (p3[0] - p1[0]) * t} ${p2[1] - (p3[1] - p1[1]) * t} ${p2[0]} ${p2[1]}`;
  }
  return d;
}

const Pine = ({ x, y, k }: { x: number; y: number; k: number }) => <g transform={`translate(${x} ${y}) scale(${k})`}><rect x="-2" y="0" width="4" height="9" fill="#7a5a3c" /><path d="M0 -22 L11 -8 L4 -8 L13 4 L-13 4 L-4 -8 L-11 -8Z" fill="#3f7a5f" /><path d="M0 -22 L5 -14 L-5 -14Z" fill="#4f8f72" /></g>;
const Maple = ({ x, y, k }: { x: number; y: number; k: number }) => <g transform={`translate(${x} ${y}) scale(${k})`}><rect x="-2" y="2" width="4" height="9" fill="#7a5a3c" /><circle cx="0" cy="-6" r="10" fill="#e08a4f" /><circle cx="-8" cy="0" r="7" fill="#d9703c" /><circle cx="8" cy="0" r="7" fill="#e6a05a" /></g>;
const Rock = ({ x, y, k }: { x: number; y: number; k: number }) => <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-12 6 L-8 -4 L0 -8 L9 -3 L13 6Z" fill="#c9c6bd" /><path d="M-4 6 L0 -8 L9 -3 L13 6Z" fill="#b5b1a6" /></g>;
const Cloud = ({ x, y, k }: { x: number; y: number; k: number }) => <g transform={`translate(${x} ${y}) scale(${k})`} fill="#eaf0f4"><ellipse cx="0" cy="0" rx="16" ry="6" /><ellipse cx="-6" cy="-5" rx="8" ry="6" /><ellipse cx="6" cy="-4" rx="9" ry="7" /></g>;

function Decor() {
  return <g aria-hidden="true">
    <path d="M0 34 L34 14 L66 26 L112 6 L160 22 L214 4 L262 20 L306 8 L340 18 V0 H0Z" fill="#e1ebe4" />
    <Cloud x={46} y={42} k={1} />
    <Pine x={34} y={322} k={1.2} /><Rock x={46} y={372} k={1} /><Pine x={312} y={286} k={1.1} /><Pine x={318} y={248} k={0.9} /><Maple x={326} y={150} k={0.8} />
    <ellipse cx="294" cy="362" rx="34" ry="15" fill="#cfe4ec" /><circle cx="286" cy="360" r="3.5" fill="#f0b5c0" /><circle cx="302" cy="365" r="3" fill="#f0b5c0" />
  </g>;
}

export function PassportBoard({ items, visitedLabel, notVisitedLabel, onPick }: {
  items: BoardItem[]; visitedLabel: string; notVisitedLabel: string; onPick: (id: string) => void;
}) {
  const byId = new Map(items.map((x) => [x.id, x]));
  const last = PASSPORT_PLACES.length - 1;
  return <div className="passport-board"><svg viewBox={`0 0 ${W} ${H}`} role="group">
    <defs>
      {PASSPORT_PLACES.map((p, i) => <clipPath id={`pp-clip-${i}`} key={p.id}><circle cx={p.x} cy={p.y} r={p.r} /></clipPath>)}
      {/* 방문 전 사진을 흑백으로: 사파리는 SVG 안 image 에 CSS filter 를 적용하지 않아 SVG 자체 필터를 씀 (색을 빼고 살짝 밝게·옅게) */}
      <filter id="pp-gray" colorInterpolationFilters="sRGB">
        <feColorMatrix type="saturate" values="0" />
        <feComponentTransfer>
          <feFuncR type="linear" slope="0.952" intercept="0.075" />
          <feFuncG type="linear" slope="0.952" intercept="0.075" />
          <feFuncB type="linear" slope="0.952" intercept="0.075" />
        </feComponentTransfer>
      </filter>
    </defs>
    <Decor />
    {PASSPORT_PLACES.slice(0, last).map((_, i) => <path key={`r${i}`} d={roadPath(i)} fill="none" stroke={byId.get(PASSPORT_PLACES[i + 1].id)?.visited ? "#cfe3da" : "#e4e1d9"} strokeWidth="16" strokeLinecap="round" />)}
    {PASSPORT_PLACES.slice(0, last).map((_, i) => <path key={`d${i}`} d={roadPath(i)} fill="none" stroke={byId.get(PASSPORT_PLACES[i + 1].id)?.visited ? "#125945" : "#fff"} strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />)}
    {PASSPORT_PLACES.map((p, i) => {
      const it = byId.get(p.id);
      if (!it) return null;
      const big = p.r > 30;
      const sx = p.x + p.r * 0.72, sy = p.y + p.r * 0.66, sr = big ? 12 : p.r > 22 ? 11 : 9;
      return <g key={p.id} className={`pp-node ${it.visited ? "done" : "todo"}`} role="button" tabIndex={0}
        aria-label={`${it.name}, ${it.visited ? visitedLabel : notVisitedLabel}`}
        onClick={() => onPick(p.id)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(p.id); } }}>
        <circle cx={p.x} cy={p.y} r={p.r + 2} fill="#fff" />
        <g clipPath={`url(#pp-clip-${i})`}>
          <circle className="pp-pic" cx={p.x} cy={p.y} r={p.r} />
          {it.photo && <image href={it.photo} filter={it.visited ? undefined : "url(#pp-gray)"} x={p.x - p.r} y={p.y - p.r} width={p.r * 2} height={p.r * 2} preserveAspectRatio="xMidYMid slice" />}
        </g>
        <circle className="pp-ring" cx={p.x} cy={p.y} r={p.r} />
        <g className="pp-seal" transform={`translate(${sx} ${sy}) rotate(-14)`}><circle r={sr} /><text dy=".35em">宮</text></g>
        <text className={`pp-name${big ? " big" : ""}`} x={p.x} y={p.y + p.r + 14}>{it.name}</text>
      </g>;
    })}
  </svg></div>;
}
