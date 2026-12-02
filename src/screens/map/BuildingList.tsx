import { useEffect, useRef, useState } from "react";
import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { Icon } from "@/components/ui/Icon";
import { Photo } from "@/components/ui/Photo";
import { isFeatured, typeLabel, usePlaces } from "@/data/places";
import { useApp } from "@/context/AppContext";
import { assetUrl } from "@/lib/assets";
import { useCard } from "@/lib/cards";

// 목록의 작은 사진. 화면 근처로 스크롤돼 온 줄만 카드(b-<번호>)를 받아 사진을 불러옴 (전체를 한꺼번에 받으면 데이터가 많이 듦)
// 카드가 없거나 사진이 없거나 불러오지 못하면 예전처럼 사진 자리 표시를 보여 줌
function Thumb({ serial, name }: { serial: number; name: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { setNear(true); return; }
    const io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const { card } = useCard(near ? `b-${serial}` : null);
  const src = card?.photo && !failed ? assetUrl(card.photo) : null;
  return <div ref={box} className="building-thumb">
    {src ? <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} /> : <Photo label={name} />}
  </div>;
}

export function BuildingList() {
  const { goToPlace } = useApp();
  const { places, status } = usePlaces();
  const [query, setQuery] = useState("");
  const keyword = query.trim().toLowerCase();

  // 한글명 · 영어명 · 태국어명 · 건물 유형에서 검색
  const results = places.filter(isFeatured).filter((p) =>
    keyword === "" ||
    p.ko.includes(keyword) ||
    p.en.toLowerCase().includes(keyword) ||
    p.th.includes(keyword) ||
    typeLabel(p.category).toLowerCase().includes(keyword)
  );

  return <div className="screen-pad"><ScreenHeader title="Buildings" />
    <label className="search-box">
      <Icon name="search" size={18} />
      <input placeholder="Search buildings" value={query} onChange={(e) => setQuery(e.target.value)} />
    </label>
    {status === "loading" && <p className="count-label">Loading…</p>}
    {status === "error" && <p className="count-label">Couldn't load the list. Please check your connection.</p>}
    {status === "ready" && <p className="count-label">{results.length} {results.length === 1 ? "place" : "places"}</p>}
    <div className="building-list">
      {status === "ready" && results.length === 0 && <p className="count-label">No buildings found</p>}
      {results.map((p) => <button className="building-card" key={p.id} onClick={() => goToPlace(p.id)}>
        <Thumb serial={p.serial} name={p.en} />
        <span className="building-copy"><strong>{p.en}</strong><small>{p.ko} · {typeLabel(p.category)}</small></span>
        <Icon name="chevron" size={18} />
      </button>)}
    </div>
  </div>;
}
