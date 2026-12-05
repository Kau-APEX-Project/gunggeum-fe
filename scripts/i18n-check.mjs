// 번역 빠진 곳을 찾는 검사.  실행: node scripts/i18n-check.mjs   (오류만 보려면 --strict 를 붙이면 빠진 번역이 있을 때 실패로 끝남)
// 기준은 src/i18n/locales/en.json. 다른 언어 파일마다 아래를 알려 줌
//   - 빠진 키 / 비어 있는 번역 / en 에 없는 남는 키 / {name} 같은 자리표시가 영어와 다른 문구
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "i18n", "locales");
const strict = process.argv.includes("--strict");
const load = (f) => JSON.parse(readFileSync(join(dir, f), "utf8"));
const holders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
// 복수형 키(key_one, key_other …)는 언어마다 필요한 종류가 달라서 기본 키(key)로 묶어서 비교
const base = (k) => k.replace(/_(zero|one|two|few|many|other)$/, "");

const en = load("en.json");
const enBases = new Set(Object.keys(en).map(base));
let problems = 0;

for (const file of readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "en.json")) {
  const lang = load(file);
  const langBases = new Set(Object.keys(lang).map(base));
  const missing = [...enBases].filter((k) => !langBases.has(k));
  const extra = [...langBases].filter((k) => !enBases.has(k));
  const empty = Object.keys(lang).filter((k) => !String(lang[k]).trim());
  const mismatch = Object.keys(lang).filter((k) => en[k] !== undefined && holders(en[k]) !== holders(lang[k]));
  console.log(`\n[${file}] 번역 ${langBases.size}/${enBases.size}개`);
  const show = (title, list) => { if (list.length) { problems += list.length; console.log(`  ${title} (${list.length})`); list.forEach((k) => console.log(`    - ${k}`)); } };
  show("빠진 키", missing); show("비어 있는 번역", empty); show("영어에 없는 남는 키", extra); show("{자리표시}가 영어와 다른 문구", mismatch);
}
console.log(problems ? `\n확인할 곳 ${problems}개` : "\n빠진 곳 없음");
if (strict && problems) process.exit(1);
