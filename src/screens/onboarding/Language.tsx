import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { Icon } from "@/components/ui/Icon";
import { useApp } from "@/context/AppContext";
import { loadLocale, useT } from "@/i18n";
import { COMING_SOON_LANGUAGES, LANGUAGES, type Lang } from "@/i18n/languages";
import { setLanguage, useLanguage } from "@/lib/language";

// 목록은 src/i18n/languages.ts 에서 옴. 선택할 수 있는 언어는 LANGUAGES, 준비 중인 언어는 COMING_SOON_LANGUAGES
export function Language() {
  const { go, back, history } = useApp();
  const current = useLanguage();
  const t = useT();
  // 처음 들어온 경우(T-00 > T-01)는 다음 온보딩 단계로, 상단 언어 칩으로 들어온 경우는 원래 화면으로 돌아간다
  // 온보딩 화면은 기록을 쌓지 않으므로(#34) 기록이 비어 있으면 온보딩 중. QR 로 바로 들어온 경우(T-31 > T-01)는 기록이 있어 T-31 로 돌아감
  const fromOnboarding = history.length === 0;
  // 번역 파일을 먼저 받아 두고 언어를 바꿈 (바뀌는 순간 영어가 잠깐 보이지 않게). 받지 못해도 영어로 이어서 진행
  const choose = (code: Lang) => {
    void loadLocale(code).then(() => { setLanguage(code); if (fromOnboarding) go("T-02"); else back(); });
  };
  return <div className="screen-pad"><ScreenHeader title={t("language.title")} /><p className="intro">{t("language.hint")}</p>
    <div className="language-list">
      {LANGUAGES.map(({ code, nativeName }) => {
        const selected = code === current;
        return <button key={code} className={`language-row ${selected ? "selected" : ""}`} onClick={() => choose(code)}>
          <span><strong>{nativeName}</strong></span>
          {selected && <span className="radio"><Icon name="check" size={14} /></span>}
        </button>;
      })}
      {COMING_SOON_LANGUAGES.map((name) => <button key={name} className="language-row" disabled>
        <span><strong>{name}</strong><small>{t("language.comingSoon")}</small></span>
      </button>)}
    </div>
  </div>;
}
