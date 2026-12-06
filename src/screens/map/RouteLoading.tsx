import { useEffect, useState } from "react";
import "@/styles/route-loading.css";
import { usePlaces, type Place } from "@/data/places";
import { useT } from "@/i18n";
import { placeName } from "@/i18n/labels";
import { assetUrl } from "@/lib/assets";
import { fetchCard } from "@/lib/api";
import { useLanguage } from "@/lib/language";

// 코스를 만드는 7초 남짓 동안 보여 줄 대표 전각들 (한글 이름으로 찾음). 앞에서부터 차례로 바뀜
const LANDMARKS = ["광화문", "근정전", "경회루", "향원정"];
const SWAP_MS = 4000; // 사진이 바뀌는 간격

export type RoutePhoto = { place: Place; src: string };

const photoCache = new Map<string, string | null>(); // 카드 번호 → 사진 주소 (없으면 null)

async function photoOf(place: Place): Promise<RoutePhoto | null> {
  const id = `b-${place.serial}`;
  if (!photoCache.has(id)) {
    try {
      const card = await fetchCard(id);
      photoCache.set(id, card.photo ? assetUrl(card.photo) : null);
    } catch {
      return null; // 실패는 기억하지 않아 다음에 다시 시도함
    }
  }
  const src = photoCache.get(id);
  if (!src) return null;
  const img = new Image();
  img.src = src; // 미리 받아 두어 로딩이 시작되자마자 바로 보이게 함
  return { place, src };
}

/** 코스 입력 화면이 열릴 때부터 사진을 미리 받아 둠. 못 받으면 빈 목록 (그때는 점 세 개만 보임) */
export function useRoutePhotos(): RoutePhoto[] {
  const { places } = usePlaces();
  const [photos, setPhotos] = useState<RoutePhoto[]>([]);
  useEffect(() => {
    if (places.length === 0) return;
    let off = false;
    const picks = LANDMARKS
      .map((name) => places.find((p) => p.ko === name) ?? places.find((p) => p.ko.startsWith(name)))
      .filter((p): p is Place => !!p);
    Promise.all(picks.map(photoOf)).then((list) => { if (!off) setPhotos(list.filter((x): x is RoutePhoto => !!x)); });
    return () => { off = true; };
  }, [places]);
  return photos;
}

export function RouteLoading({ photos }: { photos: RoutePhoto[] }) {
  const t = useT();
  const lang = useLanguage();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (photos.length < 2) return;
    const timer = window.setInterval(() => setI((n) => n + 1), SWAP_MS);
    return () => window.clearInterval(timer);
  }, [photos.length]);
  const cur = photos.length > 0 ? photos[i % photos.length] : null;
  return <div className="screen-pad route-loading" role="status">
    {cur
      ? <div className="route-slide">
          <div className="route-slide-img">{photos.map((p) => <img key={p.place.id} className={p === cur ? "on" : ""} src={p.src} alt="" decoding="async" />)}</div>
          <strong key={cur.place.id}>{placeName(cur.place, lang)}</strong>
        </div>
      : <span className="ask-dots"><i /><i /><i /></span>}
    <span>{t("route.input.planning")}</span>
  </div>;
}
