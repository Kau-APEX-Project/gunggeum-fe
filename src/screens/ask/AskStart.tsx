import { Icon } from "@/components/ui/Icon";
import { ChatInput } from "@/screens/ask/ChatInput";
import { useApp } from "@/context/AppContext";
import { useT, type MessageKey } from "@/i18n";

// 앞의 3개는 일반 질문 / 뒤의 2개는 길 묻기와 편의시설 예시
const SUGGESTIONS: MessageKey[] = ["ask.s1", "ask.s2", "ask.s3", "ask.s4", "ask.s5"];

export function AskStart() {
  const { ask } = useApp();
  const t = useT();
  return <div className="screen-pad ask-start"><div className="ask-mark"><Icon name="search" size={32} /></div><h1>{t("ask.title")}</h1><p>{t("ask.intro")}</p><h3>{t("ask.try")}</h3><div className="suggestions">{SUGGESTIONS.map((key) => { const q = t(key); return <button key={key} onClick={() => ask(q)}>{q}<Icon name="chevron" size={16} /></button>; })}</div><ChatInput /></div>;
}
