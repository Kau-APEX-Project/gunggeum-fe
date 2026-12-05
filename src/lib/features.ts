// 기능을 보일지 정하는 스위치 (시안 화면 목록·Simulate 버튼을 켜는 SHOW_PROTOTYPE 와는 별개)
// 한복 메뉴(지도 위 Services > Hanbok rental 버튼, 지도 아래 한복 안내 카드)를 보일지
// 기본값: 보임.  숨기고 싶으면 .env 에 VITE_SHOW_HANBOK=false 를 적고 다시 실행(빌드)
function flag(value: unknown, fallback: boolean): boolean {
  const v = String(value ?? "").trim().toLowerCase();
  if (["true", "1", "yes", "on"].includes(v)) return true;
  if (["false", "0", "no", "off"].includes(v)) return false;
  return fallback;
}

export const SHOW_HANBOK = flag(import.meta.env.VITE_SHOW_HANBOK, true);
