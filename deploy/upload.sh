#!/usr/bin/env bash
# 빌드 결과(dist)를 S3 에 올리고 CloudFront 캐시를 비움. 사용: BUCKET=… DISTRIBUTION_ID=… upload.sh dist
# 버킷에는 리포에 없는 파일(지도·사진·음성·카메라 모델)도 있으므로 아무것도 지우지 않음 (sync --delete 금지)
set -euo pipefail
dist=${1:?dist 폴더}
: "${BUCKET:?}" "${DISTRIBUTION_ID:?}"
[ -f "$dist/index.html" ] && [ -f "$dist/sw.js" ] && [ -d "$dist/assets" ] || { echo "빌드 결과가 온전하지 않음: $dist"; exit 1; }

put() { aws s3 cp "$@" --only-show-errors; }
LONG='public, max-age=31536000, immutable'   # 이름에 해시가 붙는 파일

# 1) 새 index.html 이 가리킬 파일부터
put "$dist/assets" "s3://$BUCKET/assets" --recursive --exclude '*.woff2' --cache-control "$LONG"
put "$dist/assets" "s3://$BUCKET/assets" --recursive --exclude '*' --include '*.woff2' --content-type font/woff2 --cache-control "$LONG"
put "$dist" "s3://$BUCKET" --recursive --exclude '*' --include 'workbox-*.js' --cache-control "$LONG"
# 2) 아이콘·사진 등 나머지
put "$dist" "s3://$BUCKET" --recursive --cache-control 'public, max-age=3600' \
  --exclude 'assets/*' --exclude 'workbox-*.js' --exclude index.html --exclude sw.js --exclude registerSW.js --exclude manifest.webmanifest
# 3) 앱이 새 버전을 알아채는 파일은 캐시 없이, 맨 마지막에
put "$dist/manifest.webmanifest" "s3://$BUCKET/manifest.webmanifest" --content-type application/manifest+json --cache-control no-cache
put "$dist/registerSW.js" "s3://$BUCKET/registerSW.js" --content-type 'text/javascript; charset=utf-8' --cache-control no-cache
put "$dist/index.html" "s3://$BUCKET/index.html" --content-type 'text/html; charset=utf-8' --cache-control no-cache
put "$dist/sw.js" "s3://$BUCKET/sw.js" --content-type 'text/javascript; charset=utf-8' --cache-control no-cache

id=$(aws cloudfront create-invalidation --distribution-id "$DISTRIBUTION_ID" --paths '/*' --query Invalidation.Id --output text)
aws cloudfront wait invalidation-completed --distribution-id "$DISTRIBUTION_ID" --id "$id"
echo "업로드와 캐시 비우기 완료"
