#!/bin/sh
cd "$(dirname "$0")" || exit 1

# 사내망 프록시가 필요하면 아래 줄의 주석(#)을 풀고 주소를 수정하세요. (줄마다 독립 적용)
# Node 24 이상(또는 22.21+)에서만 NODE_USE_ENV_PROXY가 동작합니다.
# export NODE_USE_ENV_PROXY=1
# export HTTPS_PROXY="${HTTPS_PROXY:-http://100.100.100.100:8080}"
# export HTTP_PROXY="${HTTP_PROXY:-http://100.100.100.100:8080}"
# export NO_PROXY="${NO_PROXY:-127.0.0.1,localhost}"
# 프록시가 사내 인증서로 HTTPS를 가로챌 때만 사용 (보안상 비권장, 가능하면 NODE_EXTRA_CA_CERTS=인증서.pem 사용)
# export NODE_TLS_REJECT_UNAUTHORIZED=0

exec node index.mjs
