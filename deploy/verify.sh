#!/usr/bin/env bash
# 배포 확인. 사용: verify.sh dist https://gunggeum.kr
# 없는 주소도 index.html 이 200 으로 나오므로 응답 코드가 아니라 내용과 파일 종류를 봄
set -euo pipefail
dist=${1:?dist 폴더}; site=${2:?주소}

fetch() { curl -fsS --retry 3 --max-time 30 "$@"; }
type_of() { fetch -o /dev/null -w '%{content_type}' "$site$1"; }
expect() {   # 경로, 기대하는 종류
  local got; got=$(type_of "$1")
  case "$got" in "$2"*) echo "ok   $1 ($got)" ;; *) echo "실패 $1: $got (기대: $2)"; exit 1 ;; esac
}

js=$(grep -oE '/assets/index-[^"]+\.js' "$dist/index.html" | head -1)
[ -n "$js" ] || { echo "dist/index.html 에서 번들 이름을 찾지 못함"; exit 1; }
for _ in 1 2 3 4 5 6; do
  html=$(fetch "$site/")
  case "$html" in *"$js"*) found=1; break ;; esac
  sleep 10
done
[ "${found:-}" = 1 ] || { echo "실패: 사이트가 새 번들($js)을 가리키지 않음"; exit 1; }
echo "ok   새 번들 $js"

expect "$js" text/javascript
expect /sw.js text/javascript
expect /pwa-192x192.png image/png
# 리포 밖에서 올린 파일이 그대로 있는지
expect /servermap/style.json application/json
expect /visit/data/pois.json application/json
expect /photos/151.jpg image/jpeg
expect /camera/exp_field_002_weightint8/class_mapping.json application/json
