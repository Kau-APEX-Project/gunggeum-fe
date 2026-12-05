import type { Lang } from "@/i18n/languages";

// 한복 대여 메뉴의 화면용 데이터 (실제 서버와 연결하지 않는 시연용)
// 내용을 바꿀 때는 이 파일만 고치면 됨. 사진은 public/hanbok/ 폴더에 같은 이름으로 넣으면 바뀜
//   hero.jpg(목록 위 큰 사진), shop-1.jpg ~ shop-4.jpg(가게 사진: 목록의 작은 사진과 상세의 큰 사진에 모두 쓰임)
// 글은 { en, th } 처럼 언어별로 적음. 언어를 더 늘리면 같은 자리에 그 언어 코드를 추가
export type L10n = { en: string; th: string };

// 가격표와 필터의 열쇠(영어 그대로 유지: 화면에 보이는 이름은 번역 파일의 hanbok.dur.* 에서 옴)
export const hbOptions: Record<string, number> = { Classic: 0, "Modern fusion": 3000, "Royal court": 5000 };
export const hbAcc: Record<string, number> = { "Hair accessory": 3000, "Traditional bag": 4000, "Photo props set": 5000 };

export const hbHeroImage = "hero.jpg";

export const hanbokShops: {
  name: string; // 가게 이름은 상호라서 번역하지 않음
  image: string;
  dist: number; rating: number; reviews: number;
  prices: Record<string, number>;
  desc: L10n; included: L10n[]; pickup: L10n;
}[] = [
  {
    name: "Hanbok Dream", image: "shop-1.jpg", dist: 150, rating: 4.8, reviews: 312,
    prices: { "2 hours": 18000, "4 hours": 25000, "Full day": 35000 },
    desc: { en: "A friendly shop beside the palace's main gate with over 300 outfits in modern and classic styles. English, Chinese and Vietnamese spoken.", th: "ร้านบรรยากาศเป็นกันเองข้างประตูหลักของพระราชวัง มีชุดมากกว่า 300 ชุดทั้งสไตล์โมเดิร์นและคลาสสิก พนักงานพูดภาษาอังกฤษ จีน และเวียดนามได้" },
    included: [
      { en: "Hanbok top and bottom", th: "ชุดฮันบกท่อนบนและท่อนล่าง" }, { en: "Shoes", th: "รองเท้า" },
      { en: "Hair styling basics", th: "จัดทรงผมเบื้องต้น" }, { en: "Locker for your belongings", th: "ล็อกเกอร์เก็บของ" },
    ],
    pickup: { en: "Pickup and return at the shop, 2 min walk from Gwanghwamun Gate. Return within your rental period.", th: "รับและคืนชุดที่ร้าน เดินจากประตูกวางฮวามุน 2 นาที คืนชุดภายในระยะเวลาเช่า" },
  },
  {
    name: "Gungmoon Hanbok", image: "shop-2.jpg", dist: 280, rating: 4.6, reviews: 198,
    prices: { "2 hours": 15000, "4 hours": 22000, "Full day": 30000 },
    desc: { en: "Classic hanbok in soft palace colours, popular for photos at Geunjeongjeon and Gyeonghoeru.", th: "ฮันบกสไตล์คลาสสิกโทนสีนุ่มนวลแบบราชสำนัก เป็นที่นิยมสำหรับถ่ายภาพที่กึนจองจอนและคยองโฮรู" },
    included: [
      { en: "Hanbok top and bottom", th: "ชุดฮันบกท่อนบนและท่อนล่าง" }, { en: "Shoes", th: "รองเท้า" }, { en: "Locker", th: "ล็อกเกอร์" },
    ],
    pickup: { en: "Pickup and return at the shop near Gyeongbokgung Station, Exit 5.", th: "รับและคืนชุดที่ร้านใกล้สถานีคยองบกกุง ทางออก 5" },
  },
  {
    name: "Sunrise Hanbok Atelier", image: "shop-3.jpg", dist: 620, rating: 4.9, reviews: 87,
    prices: { "4 hours": 32000, "Full day": 45000 },
    desc: { en: "Premium royal-court style outfits with professional hair styling. Limited slots each day.", th: "ชุดสไตล์ราชสำนักระดับพรีเมียมพร้อมช่างจัดทรงผมมืออาชีพ จำกัดจำนวนคิวต่อวัน" },
    included: [
      { en: "Premium hanbok set", th: "ชุดฮันบกพรีเมียม" }, { en: "Shoes and bag", th: "รองเท้าและกระเป๋า" },
      { en: "Professional hair styling", th: "ช่างจัดทรงผมมืออาชีพ" }, { en: "Locker", th: "ล็อกเกอร์" },
    ],
    pickup: { en: "Pickup and return at the atelier in Samcheong-dong. Free shuttle to the palace gate.", th: "รับและคืนชุดที่ห้องเสื้อในซัมชองดง มีรถรับส่งฟรีไปยังประตูพระราชวัง" },
  },
  {
    name: "Bukchon Hanbok House", image: "shop-4.jpg", dist: 1100, rating: 4.5, reviews: 143,
    prices: { "2 hours": 14000, "4 hours": 20000, "Full day": 28000 },
    desc: { en: "Budget-friendly rentals in the Bukchon hanok village, a short walk from the palace.", th: "ร้านเช่าราคาประหยัดในหมู่บ้านฮันอกบุกชอน เดินไปพระราชวังได้ไม่ไกล" },
    included: [{ en: "Hanbok top and bottom", th: "ชุดฮันบกท่อนบนและท่อนล่าง" }, { en: "Shoes", th: "รองเท้า" }],
    pickup: { en: "Pickup and return at the shop in Bukchon, 12 min walk from the palace.", th: "รับและคืนชุดที่ร้านในบุกชอน เดินไปพระราชวัง 12 นาที" },
  },
];

/** 그 언어의 글을 고름. 없으면 영어 */
export const pickText = (text: L10n, lang: Lang): string => (text as Record<string, string>)[lang] || text.en;

// 날짜: 오늘부터 4일을 보여 줌. 예약에는 "2026-12-05" 같은 날짜 글자를 저장하고, 화면에 보일 때 그 언어로 바꿈
export const HB_DAYS = 4;
const pad = (n: number) => String(n).padStart(2, "0");
export function hbDateISO(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function formatHbDate(iso: string, lang: Lang): string {
  const [y, m, d] = iso.split("-").map(Number);
  const locale = lang === "th" ? "th-TH-u-ca-gregory" : lang; // 태국어는 불기(2569)가 아니라 서기로
  return new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric" }).format(new Date(y, m - 1, d));
}
