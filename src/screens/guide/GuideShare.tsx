import "@/styles/connect.css";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { QrImage } from "@/components/ui/QrImage";
import { useApp } from "@/context/AppContext";
import { useGuideSession } from "@/lib/sessionStore";
import { GuideBrand } from "@/screens/guide/GuideBrand";

// G-02 QR 공유. 세션을 만들면 서버가 준 코드(GB-1042 형식)와 참가 링크로 진짜 QR 을 만든다
export function GuideShare() {
  const { go, startSession, notify } = useApp();
  const real = useGuideSession();
  // 세션 없이 시안 목록에서 바로 열었을 때는 예시 값을 보여줌
  const session = real ?? { code: "GB-1042", joinUrl: `${window.location.origin}/live/GB-1042`, title: "Afternoon Palace Tour" };
  const copy = (text: string, msg: string) => { navigator.clipboard?.writeText(text).catch(() => {}); notify(msg); };
  return <div className="guide-screen share compact screen-pad"><GuideBrand />
    <div className="share-step"><span>2 / 3단계</span><div className="steps"><i className="done" /><i className="on" /><i /></div></div>
    <h1>세션 공유</h1><p>관광객이 QR을 스캔하면 실시간 자막과 함께 참여합니다.</p>
    <div className="share-card">
      <div className="share-title"><strong>{session.title}</strong><span className="status-chip">준비 완료</span></div>
      <div className="share-qr"><QrImage value={session.joinUrl} size={196} label="세션 QR" /></div>
      <span className="share-label">세션 코드</span>
      <div className="session-code" aria-label={`세션 코드 ${session.code.split("").join(" ")}`}>{session.code}</div>
      <div className="share-actions">
        <button onClick={() => copy(session.code, "세션 코드를 복사했습니다")}>코드 복사</button>
        <button onClick={() => copy(session.joinUrl, "참여 링크를 복사했습니다")}>링크 복사</button>
      </div>
    </div>
    <div className="join-status" role="status"><span><i /> 관광객을 기다리는 중</span></div>
    <div className="flow-buttons"><Button onClick={() => { startSession(); go("G-03"); }}><Icon name="mic" /> 해설 시작</Button><button className="text-button" onClick={() => go("G-01")}>세션 정보 수정</button></div></div>;
}
