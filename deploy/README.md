# 자동 배포 (CD): GitHub Actions → S3 · CloudFront

main 에 합쳐지면 검사를 통과한 커밋을 https://gunggeum.kr 에 배포합니다. AWS 키를 저장하지 않습니다.

1. `deploy.yml` 이 `ci.yml` 검사를 먼저 돌리고 빌드함
2. GitHub `production` 환경의 승인을 기다림
3. OIDC 로 AWS 역할을 빌려 `upload.sh` 로 S3 에 올리고 CloudFront 캐시를 비움
4. `verify.sh` 로 사이트가 새 번들을 가리키는지, 지도·사진 같은 기존 파일이 그대로인지 확인

버킷에는 리포에 없는 파일(`servermap/`, `visit/`, `photos/`, `audio/`, `camera/`)도 있습니다. 배포는 **아무 파일도 지우지 않으며**, 이 파일들은 지금처럼 따로 올립니다.

## 준비 (처음 한 번)

| 순서 | 어디서 | 할 일 |
| --- | --- | --- |
| 1 | AWS IAM | 역할 `gunggeum-fe-github-deploy` 만들기: 신뢰 `iam-trust.json`, 권한 `iam-permissions.json` (`<...>` 를 채움). OIDC 공급자는 BE 배포 때 만든 것을 같이 씀 |
| 2 | GitHub 설정 | 환경 `production`: 승인자 지정, 배포 브랜치 `main` 만, secret `AWS_DEPLOY_ROLE_ARN`·`S3_BUCKET`·`CLOUDFRONT_DISTRIBUTION_ID` (변수로 두면 공개 로그에 보임) |
| 3 | GitHub 설정 | 리포 변수 `VITE_API_BASE` (BE 주소). `VITE_ASSET_BASE` 는 비워 둠 |
| 4 | GitHub 설정 | 리포 변수 `DEPLOY_ENABLED=1` (이때부터 배포가 켜짐. 끄려면 지움) |

## 다시 배포 · 되돌리기

- 다시 배포: Actions → deploy → Run workflow (main)
- 되돌리기: main 에서 문제 커밋을 revert 해서 합침
- 승인을 기다리는 배포가 있으면 다음 배포는 그 뒤에서 기다림. 건너뛰려면 앞의 것을 거절(Reject)
