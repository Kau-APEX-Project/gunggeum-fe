import { useEffect, useState } from "react";
import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { usePlaces } from "@/data/places";
import { PASSPORT_PLACES } from "@/data/passport";
import { useApp } from "@/context/AppContext";
import { useT } from "@/i18n";
import { placeName } from "@/i18n/labels";
import { assetUrl } from "@/lib/assets";
import { fetchCard } from "@/lib/api";
import { useLanguage } from "@/lib/language";
import { useVisit } from "@/lib/visitStore";
import { PassportBoard } from "./PassportBoard";

// 이름 뒤 괄호 설명을 뗌: "Hyangwonjeong (Pavilion)" → "Hyangwonjeong". 태국어 이름은 괄호 설명이 붙어 길어서 원 밑에 안 들어감
const shortName = (name: string) => name.replace(/\s*[(（].*$/, "").trim() || name;

const photoCache = new Map<string, string | null>(); // 카드 번호 → 사진 주소 (없으면 null)

/** 도장판 원 안에 넣을 전각 카드 사진. 받는 대로 하나씩 채워지고, 못 받은 곳은 빈 원으로 둠 */
function usePassportPhotos(serials: Record<string, number>): Record<string, string> {
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const key = JSON.stringify(serials);
  useEffect(() => {
    let off = false;
    Object.entries(serials).forEach(async ([id, serial]) => {
      const card = `b-${serial}`;
      if (!photoCache.has(card)) {
        try {
          const res = await fetchCard(card);
          photoCache.set(card, res.photo ? assetUrl(res.photo) : null);
        } catch { return; } // 실패는 기억하지 않아 다음에 다시 시도함
      }
      const src = photoCache.get(card);
      if (src && !off) setPhotos((cur) => ({ ...cur, [id]: src }));
    });
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return photos;
}

// 공유 버튼은 개발·시연·배포 모두 항상 보이고, 누르면 "복사됨" 알림만 뜸 (실제 공유 기능은 없음)
// 디지털 여권(도장판): GPS 방문 판정으로 스탬프를 받은 곳은 색과 도장이 생기고, 누르면 그 전각 안내로 이어짐
export function Passport() {
  const { notify, goToPlace } = useApp();
  const { visited } = useVisit();
  const { places } = usePlaces();
  const t = useT();
  const lang = useLanguage();
  const done = PASSPORT_PLACES.filter((p) => visited.includes(p.id)).length;
  const serials: Record<string, number> = {};
  for (const p of PASSPORT_PLACES) { const place = places.find((x) => x.id === p.id); if (place) serials[p.id] = place.serial; }
  const photos = usePassportPhotos(serials);
  // 이름은 건물 데이터에서 선택한 언어로 찾고, 아직 못 받았거나 없으면 여권 목록의 영어 이름
  const items = PASSPORT_PLACES.map((p) => {
    const place = places.find((x) => x.id === p.id);
    return { id: p.id, name: place ? shortName(placeName(place, lang)) : p.en, photo: photos[p.id], visited: visited.includes(p.id) };
  });
  return <div className="screen-pad"><ScreenHeader title={t("passport.title")} /><div className="passport-head"><div><strong>{done} <span>{t("passport.progress", { total: PASSPORT_PLACES.length })}</span></strong><p>{t("passport.keep")}</p></div><Icon name="stamp" size={42} /></div>
    <PassportBoard items={items} visitedLabel={t("passport.visited")} notVisitedLabel={t("passport.notVisited")} onPick={(id) => goToPlace(id)} />
    <Button secondary onClick={() => notify("Passport link copied (simulated).")}>Share passport</Button></div>;
}
