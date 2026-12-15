import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useT } from "@/i18n";

type Detector = { detect(source: CanvasImageSource): Promise<{ rawValue: string }[]> };
type DecodeQr = (data: Uint8ClampedArray, width: number, height: number) => { data: string } | null;

const SCAN_WIDTH = 640; // 직접 해독할 때 화면 한 장을 이 너비로 줄여서 읽음 (빠르게)

// 화면 안 QR 스캐너: 후면 카메라를 켜서 QR 이 읽히면 그 글자를 onResult 로 넘김
// 읽는 방법: 브라우저에 BarcodeDetector 가 있으면(안드로이드 크롬 등) 그것을, 없으면(아이폰 사파리 등) jsQR 로 직접 읽음
// 카메라를 못 켜면 안내 문구를 보여 주므로, 부모 화면의 코드 입력으로 이어서 쓸 수 있음
export function QrScanner({ onResult, onClose }: { onResult: (text: string) => void; onClose: () => void }) {
  const t = useT();
  const videoRef = useRef<HTMLVideoElement>(null);
  const resultRef = useRef(onResult);
  resultRef.current = onResult;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let stopped = false;
    let timer = 0;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera");
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        const video = videoRef.current;
        if (stopped || !video) { stream.getTracks().forEach((tr) => tr.stop()); return; }
        video.srcObject = stream;
        await video.play().catch(() => {});
        const BD = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }).BarcodeDetector;
        const detector = BD ? new BD({ formats: ["qr_code"] }) : null;
        const decode: DecodeQr | null = detector ? null : (await import("jsqr")).default;
        const canvas = document.createElement("canvas");
        const read = async (): Promise<string> => {
          if (detector) return (await detector.detect(video))[0]?.rawValue ?? "";
          const scale = Math.min(1, SCAN_WIDTH / video.videoWidth);
          canvas.width = Math.round(video.videoWidth * scale);
          canvas.height = Math.round(video.videoHeight * scale);
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (!ctx || !decode) return "";
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
          return decode(img.data, img.width, img.height)?.data ?? "";
        };
        const tick = async () => {
          if (stopped) return;
          if (video.readyState >= 2 && video.videoWidth) {
            let text = "";
            try { text = await read(); } catch { /* 이번 장은 못 읽음: 다음 장에서 다시 */ }
            if (text && !stopped) { stopped = true; resultRef.current(text); return; }
          }
          timer = window.setTimeout(tick, 200);
        };
        tick();
      } catch {
        if (!stopped) setFailed(true);
      }
    })();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  return <div className="qr-scan" role="dialog" aria-modal="true" aria-label={t("live.scan.title")}>
    <video ref={videoRef} className="qr-video" playsInline muted autoPlay aria-hidden="true" />
    <div className="qr-top"><button onClick={onClose} aria-label={t("common.close")}><Icon name="close" /></button><strong>{t("live.scan.title")}</strong><i /></div>
    <div className="qr-frame" aria-hidden="true"><span /><span /><span /><span /></div>
    <p className="qr-hint" role={failed ? "alert" : "status"}>{failed ? t("live.scan.error") : t("live.scan.hint")}</p>
  </div>;
}
