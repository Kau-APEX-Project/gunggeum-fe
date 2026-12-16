import { useEffect } from "react";
import { VisitWatcher } from "@/components/layout/VisitWatcher";
import { useApp } from "@/context/AppContext";
import { getLanguage } from "@/lib/language";
import { parseGuideInvite, parseLiveCode, savePendingInvite } from "@/lib/liveProtocol";
import { joinLive, restoreLive } from "@/lib/liveStore";

// 화면에 보이지 않지만 앱 전체에서 한 번만 돌아야 하는 일들을 모아 둔 부품(App 안에 한 번만 둠)
//  1) 방문 판정 이벤트 처리 (VisitWatcher)
//  2) QR 로 들어온 주소(/live/GB-1042) 처리: 세션에 바로 입장해서 자막 화면(T-31)으로
//     QR 주소가 아니면, 새로고침 전에 들어가 있던 세션을 되살림 (자막 기록 그대로, Live Tour 탭으로 돌아감)
//  3) 해설사 초대 QR 로 들어온 주소(/#invite=gi_xxxxxxxx) 처리: 코드를 잠깐 보관하고 주소창에서 지운 뒤 세션 만들기(G-01)로
export function AppEffects() {
  const { go, jump } = useApp();
  useEffect(() => {
    const code = parseLiveCode(window.location.pathname);
    if (!code) { void restoreLive(); return; }
    window.history.replaceState(null, "", "/");
    joinLive(code, getLanguage()).then((result) => (result === "ended" ? go("T-32") : jump("T-31")));
  }, []);
  useEffect(() => {
    const invite = parseGuideInvite(window.location.hash);
    if (!invite) return;
    savePendingInvite(invite);
    window.history.replaceState(null, "", window.location.pathname + window.location.search); // 코드가 주소창·방문 기록에 남지 않게 지움
    jump("G-01");
  }, []);
  return <VisitWatcher />;
}
