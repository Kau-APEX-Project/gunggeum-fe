import type { MessageKey } from "@/i18n";
import type { ApiErrorKind } from "@/lib/apiTypes";
import { isSetupError } from "@/lib/cameraStore";

// 서버·인식기가 주는 오류 종류를 번역 키로 바꿈. 화면에서는  t(askErrorKey(kind))  처럼 씀
// (예전 askErrorText / cameraErrorText 는 영어 문장을 바로 돌려줘서 번역할 수 없었음)

export function askErrorKey(kind?: ApiErrorKind): MessageKey {
  switch (kind) {
    case "rate_limit": return "ask.err.rateLimit";
    case "bad_request": return "ask.err.badRequest";
    case "timeout": return "ask.err.timeout";
    default: return "ask.err.generic";
  }
}

export function cameraErrorKey(code: string): MessageKey {
  switch (code) {
    case "INVALID_IMAGE": return "camera.err.size";
    case "IMAGE_DECODE_FAILED": return "camera.err.decode";
    case "UNMAPPED_CARD": return "camera.err.unmapped";
    case "INFERENCE_FAILED":
    case "INVALID_OUTPUT": return "camera.err.failed";
    default: return isSetupError(code) ? "camera.err.setup" : "camera.err.generic";
  }
}
