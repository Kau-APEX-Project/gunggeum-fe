import { useState } from "react";
import "@/styles/hanbok-img.css";
import { Photo } from "@/components/ui/Photo";

// public/hanbok/<파일> 의 사진을 보여 줌. 파일이 없거나 불러오지 못하면 예전처럼 사진 자리 표시를 보여 줌
export function HanbokImage({ file, label, className = "" }: { file: string; label: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Photo label={label} className={className} />;
  return <img className={`photo-box hb-img ${className}`} src={`${import.meta.env.BASE_URL}hanbok/${file}`} alt={label} loading="lazy" decoding="async" onError={() => setFailed(true)} />;
}
