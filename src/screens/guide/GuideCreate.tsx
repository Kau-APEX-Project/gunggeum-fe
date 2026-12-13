import { useState } from "react";
import "@/styles/connect.css";
import { Button } from "@/components/ui/Button";
import { useApp } from "@/context/AppContext";
import { createSession } from "@/lib/api";
import { ApiError } from "@/lib/apiTypes";
import { clearPendingInvite, getPendingInvite } from "@/lib/liveProtocol";
import { saveSession } from "@/lib/sessionStore";
import { GuideBrand } from "@/screens/guide/GuideBrand";
import { guideErrorText } from "@/screens/guide/guideText";

// G-01 세션 만들기. 기능명세서 v0.3 기준: 제목(선택), 가이드 접근 코드, 원본 언어(한국어 고정), 음성 미저장 동의.
export function GuideCreate() {
  const { guideConsent, setGuideConsent, go } = useApp();
  const [title, setTitle] = useState("Afternoon Palace Tour");
  const [accessCode, setAccessCode] = useState(() => getPendingInvite()); // 초대 QR 로 들어왔으면 코드가 미리 채워짐
  const [busy, setBusy] = useState(false);
  const [codeError, setCodeError] = useState(false); // 접근 코드가 틀림 (403)
  const [notice, setNotice] = useState("");           // 그 밖의 오류 문구

  async function create() {
    setBusy(true);
    setCodeError(false);
    setNotice("");
    try {
      const cleanTitle = title.trim();
      const s = await createSession({ consent: true, accessCode: accessCode.trim(), title: cleanTitle || undefined });
      clearPendingInvite(); // 초대 코드는 한 번만 쓸 수 있으므로 성공하면 지움
      saveSession({ code: s.code, joinUrl: s.joinUrl, guideToken: s.guideToken, title: cleanTitle || "Palace tour", startedAt: s.startedAt });
      go("G-02");
    } catch (e) {
      const kind = e instanceof ApiError ? e.kind : "network";
      if (kind === "forbidden") { clearPendingInvite(); setCodeError(true); } // 틀렸거나 이미 쓴 코드는 다시 쓸 수 없으므로 지움
      else setNotice(guideErrorText(kind));
    } finally {
      setBusy(false);
    }
  }

  return <div className="guide-screen compact screen-pad"><GuideBrand /><h1>통역 세션 만들기</h1><p>공식 통역 세션을 만듭니다. 관광객은 세션이 진행되는 동안 실시간 투어 화면에서 참여합니다.</p>
    <label className="field-label">투어 제목 (선택, 관광객에게 그대로 보입니다)<input value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} /></label>
    <label className="field-label">해설사 접근 코드<input type="password" autoComplete="off" placeholder="받은 코드를 입력하세요" value={accessCode} onChange={(e) => { setAccessCode(e.target.value); setCodeError(false); }} /></label>
    {codeError && <p className="field-error" role="alert">{accessCode.trim().startsWith("gi_") ? "초대 코드가 만료되었거나 이미 사용되었을 수 있습니다. 운영자에게 새 초대 QR 을 요청하세요." : "해설사 접근 코드가 올바르지 않습니다."}</p>}
    <div className="field-label">원본 언어<div className="fixed-field">한국어 <span>고정</span></div></div>
    <label className="consent"><input type="checkbox" checked={guideConsent} onChange={(e) => setGuideConsent(e.target.checked)} /><span>내 음성이 텍스트로 변환되며 <strong>저장되지 않는다</strong>는 것에 동의합니다.</span></label>
    <p className="privacy-copy">음성은 실시간으로 텍스트로 변환·번역된 뒤 바로 폐기됩니다. 녹음 파일은 저장되지 않으며, 세션 동안 관광객에게는 자막 텍스트만 보여 줍니다.</p>
    {notice && <p className="form-notice" role="alert">{notice}</p>}
    <div className="flow-buttons"><Button disabled={!guideConsent || !accessCode.trim() || busy} onClick={create}>{busy ? "만드는 중…" : "세션 만들기"}</Button><button className="text-button" onClick={() => go("T-00")}>뒤로</button></div></div>;
}
