import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { useT, type MessageKey } from "@/i18n";
import { formatWhen, useNotices } from "@/lib/notices";

// 공지 유형(서버가 주는 값) → 번역 키. 모르는 유형은 밑줄만 공백으로 바꿔 그대로 보여 줌
const TYPE_KEY: Record<string, MessageKey> = { tour_cancelled: "notice.type.tourCancelled", weather: "notice.type.weather", event_change: "notice.type.eventChange" };

// T-50 공지 목록. 서버의 최신순 공지(최대 20건)를 유형 태그, 시각, 제목, 본문으로 표시하고, 출처 링크(sourceUrl)가 있으면 "View original" 을 보여 줌
// 제목·본문은 서버가 선택한 언어로 보내 줌(번역이 없으면 한국어 원문)
export function Notices() {
  const { status, notices, reload } = useNotices();
  const t = useT();
  const empty = notices.length === 0;
  const typeText = (type: string) => TYPE_KEY[type] ? t(TYPE_KEY[type]) : type ? type.replace(/_/g, " ") : t("notice.type.default");
  return <div className="screen-pad"><ScreenHeader title={t("topbar.notices")} />
    {empty && status !== "error" && status !== "ready" && <p role="status">{t("common.loading")}</p>}
    {empty && status === "ready" && <p>{t("notice.none")}</p>}
    {empty && status === "error" && <div role="alert"><p>{t("notice.loadFail")}</p><button className="ask-btn" onClick={reload}>{t("common.tryAgain")}</button></div>}
    <div className="notice-list">{notices.map((n) => <article key={n.id}>
      <span className="tag">{typeText(n.type)}</span>
      <h2>{n.title}</h2>
      {n.body && <p style={{ fontSize: 12, lineHeight: 1.5, margin: "0 0 8px" }}>{n.body}</p>}
      {n.publishedAt !== null && <time>{formatWhen(n.publishedAt)}</time>}
      {n.sourceUrl && <a href={n.sourceUrl} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: 6, fontSize: 12, textDecoration: "underline", color: "inherit" }}>{t("notice.viewOriginal")}</a>}
    </article>)}</div>
  </div>;
}
