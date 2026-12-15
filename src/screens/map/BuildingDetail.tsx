import { useEffect, useState } from "react";
import "@/styles/card-credit.css";
import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Photo } from "@/components/ui/Photo";
import { useApp } from "@/context/AppContext";
import { usePlaces } from "@/data/places";
import { useT } from "@/i18n";
import { categoryLabel, localized, placeName } from "@/i18n/labels";
import { setGuideTrack } from "@/lib/audioStore";
import { assetUrl } from "@/lib/assets";
import { useCard } from "@/lib/cards";
import { useLanguage } from "@/lib/language";
import { navigateTo } from "@/lib/navStore";
import { setManualPoi, useVisit } from "@/lib/visitStore";
import { AnswerText } from "@/screens/ask/AnswerText";

const SAMPLE_SERIAL = 160; // 건물을 고르지 않고 들어오면(도착 알림·스캔 등) 근정전(serial 160)을 보여 줌

export function BuildingDetail() {
  const { setNoun, setAudio, setAudioPlaying, ask, go, selectedPlaceId } = useApp();
  const { places } = usePlaces();
  const lang = useLanguage();
  const t = useT();
  const visit = useVisit();
  const weak = visit.tracking === "on" && visit.weakGps; // 위치가 불확실할 때만 "I'm here now" 를 보여 줌 (S-03)
  const picked = places.find((p) => p.id === selectedPlaceId);
  const shown = picked ?? places.find((p) => p.serial === SAMPLE_SERIAL);
  const name = shown ? placeName(shown, lang) : "Geunjeongjeon";
  const askName = shown?.en ?? "Geunjeongjeon"; // 서버에 보내는 질문은 영어 이름으로
  const korean = shown?.ko ?? "근정전";
  const tag = (shown ? categoryLabel(shown.category, t) : t("place.type.hall")).toUpperCase();

  // 설명과 사진은 서버 카드(b-<serial>)에서 받아 옴
  const card = useCard(`b-${shown?.serial ?? SAMPLE_SERIAL}`);
  const c = card.card;
  const body = c ? localized(c, "text", lang) ?? c.text : "";
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  useEffect(() => { setFailedPhoto(null); }, [shown?.id]);
  const photoOk = !!c?.photo && failedPhoto !== c.photo;

  return <div className="detail-screen"><ScreenHeader title={t("detail.title")} />
    {photoOk
      ? <img className="hero-photo" style={{ objectFit: "cover", display: "block" }} src={assetUrl(c!.photo!)} alt={name} onError={() => setFailedPhoto(c!.photo)} />
      : <Photo label={name} className="hero-photo" />}
    <div className="detail-body">
    <span className="tag">{tag}</span><h1>{name}</h1><p className="korean">{korean}</p>
    <Button onClick={() => { setGuideTrack(shown ?? null); setAudio(true); setAudioPlaying(true); }}><Icon name="headphones" /> {t("detail.playAudio")}</Button>
    {weak && shown && <Button secondary className="here-now" onClick={() => { setManualPoi(shown.id); go("T-10"); }}><Icon name="location" /> {t("detail.hereNow")}</Button>}
    <h3>{t("detail.about")}</h3>
    {card.status === "loading" && <p className="body-copy" role="status">{t("common.loading")}</p>}
    {card.status === "error" && <><p className="body-copy">{t("detail.loadFail")}</p><button className="text-link" onClick={card.reload}>{t("common.tryAgain")}</button></>}
    {c && <div className="body-copy"><AnswerText text={body} onCard={(id) => setNoun(`card:${id}`)} /></div>}
    <div className="detail-actions"><Button secondary onClick={() => { void navigateTo(shown?.id ?? "place:geunjeongjeon-hall"); go("T-16"); }}><Icon name="route" /> {t("detail.navigate")}</Button><Button secondary onClick={() => { ask(`Tell me more about ${askName}`); }}><Icon name="ask" /> {t("detail.askAbout")}</Button></div>
    {photoOk && (c?.photo_source || c?.photo_license) && <p className="card-credit">{t("photo.credit", { credit: [c?.photo_source, c?.photo_license].filter(Boolean).join(" · ") })}</p>}
  </div></div>;
}
