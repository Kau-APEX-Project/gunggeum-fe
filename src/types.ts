export type ScreenId =
  | "T-00" | "T-01" | "T-02"
  | "T-10" | "T-11" | "T-12" | "T-13" | "T-14" | "T-15" | "T-16"
  | "T-20" | "T-21" | "T-22"
  | "T-30" | "T-31" | "T-32"
  | "T-40" | "T-41" | "T-42" | "T-43" | "T-44"
  | "T-60" | "T-61" | "T-62" | "T-63" | "T-64" | "T-65" | "T-65A"
  | "T-50" | "T-51"
  | "G-01" | "G-02" | "G-03" | "G-04"
  | "S-01" | "S-02" | "S-03" | "S-04" | "S-05" | "S-06";

export type IconName =
  | "arrow" | "ask" | "bell" | "camera" | "check" | "chevron" | "close"
  | "compass" | "headphones" | "info" | "list" | "location" | "map" | "mic"
  | "pause" | "play" | "route" | "search" | "send" | "stamp" | "tour";

export type HbBooking = { date: number; time: string; duration: string; adults: number; children: number; option: string; acc: string[] };

// 예약 기록: 화면에 보이는 글(가게 이름·날짜·픽업 안내)은 저장하지 않고 값(가게 번호, "2026-12-05" 같은 날짜)만 저장해서 언어가 바뀌어도 맞게 보임
export type HbRecord = { code: string; shopIdx: number; date: string; time: string; people: number; duration: string; total: number; status: string };
