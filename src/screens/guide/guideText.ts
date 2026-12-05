import type { ApiErrorKind } from "@/lib/apiTypes";

// 해설사 화면은 한국어로만 보여 줌 (해설사는 한국인이라 번역 사전(i18n)을 거치지 않음)
// 관광객 화면의 sessionErrorText 는 영어 문구라서, 해설사 화면용으로 따로 둠
export function guideErrorText(kind?: ApiErrorKind): string {
  switch (kind) {
    case "forbidden": return "해설사 접근 코드가 올바르지 않습니다.";
    case "rate_limit": return "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.";
    case "bad_request": return "음성 정책에 동의했는지, 입력한 내용이 맞는지 확인해 주세요.";
    case "unauthorized": return "이 기기에서는 더 이상 이 세션을 제어할 수 없습니다.";
    default: return "서버에 연결할 수 없습니다. 연결을 확인하고 다시 시도해 주세요.";
  }
}
