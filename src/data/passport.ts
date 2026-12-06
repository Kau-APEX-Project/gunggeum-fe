// 디지털 여권(도장판)에 쓰는 장소 목록과 화면 배치
// id 는 pois.json 의 id 와 같아야 함
// x, y, r 은 도장판 그림(가로 340 × 세로 400 칸)에서 원의 가운데 위치와 반지름
// 배열 순서가 곧 길이 이어지는 순서이고, 위쪽이 북쪽이 되도록 실제 경복궁 방향을 줄여 맞춤

export type PassportPlace = { id: string; en: string; x: number; y: number; r: number };

export const PASSPORT_PLACES: PassportPlace[] = [
  { id: "place:gwanghwamun-gate", en: "Gwanghwamun", x: 100, y: 352, r: 25 },
  { id: "place:heungnyemun-gate", en: "Heungnyemun", x: 238, y: 322, r: 19 },
  { id: "place:sujeongjeon", en: "Sujeongjeon", x: 78, y: 268, r: 19 },
  { id: "place:gyeonghoeru-pavilion", en: "Gyeonghoeru", x: 92, y: 178, r: 35 },
  { id: "place:geunjeongjeon-hall", en: "Geunjeongjeon", x: 228, y: 212, r: 35 },
  { id: "place:gangnyeongjeon", en: "Gangnyeongjeon", x: 212, y: 122, r: 26 },
  { id: "place:gyotaejeon", en: "Gyotaejeon", x: 112, y: 98, r: 19 },
  { id: "place:p-25", en: "Geoncheonggung", x: 176, y: 44, r: 24 },
  { id: "place:hyangwonjeong", en: "Hyangwonjeong", x: 286, y: 70, r: 35 },
];

// 장소와 장소 사이 길이 지나가는 중간 점 (PASSPORT_PLACES 의 i 번째 → i+1 번째)
export const PASSPORT_ROAD: [number, number][][] = [
  [[168, 376]],
  [[212, 294], [160, 279], [109, 276]],
  [[40, 257], [29, 230], [40, 206]],
  [[128, 215], [157, 241], [186, 248], [208, 235]],
  [[274, 208], [304, 172], [272, 136]],
  [[165, 125]],
  [[109, 80], [119, 61], [138, 44], [157, 36]],
  [[212, 30], [248, 36], [270, 50]],
];

export const PASSPORT_IDS = PASSPORT_PLACES.map((p) => p.id);
