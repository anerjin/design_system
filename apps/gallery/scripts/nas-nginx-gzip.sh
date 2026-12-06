#!/bin/bash
# ui.xplay.kr(Web Station 정적 웹사이트 neowave-ui)에 gzip 압축을 켠다. NAS에서 root로 한 번 실행한다.
# Web Station UI에는 압축 옵션이 없어, 서비스 설정이 불러오는 공식 사용자 자리
# /usr/local/etc/nginx/conf.d/<서비스 UUID>/user.conf* 에 user.conf.neowave를 둔다.
# nginx -t가 실패하면 파일을 지우고 원래대로 둔다. 기록은 /volume1/web/tmp/nw-nginx-out.txt.
# (http → https 301과 HSTS는 Web Station 포털의 HSTS 체크박스가 넣는다)
OUT=/volume1/web/tmp/nw-nginx-out.txt
exec > "$OUT" 2>&1
trap 'chmod 644 "$OUT"' EXIT
echo "== $(date)"
VHOST=$(grep -rl "server_name ui\.xplay\.kr" /usr/local/etc/nginx/sites-available 2>/dev/null | head -1)
SVC=$(grep -o 'include conf\.d/\.service\.[^;*]*\.conf' "$VHOST" 2>/dev/null | head -1 | awk '{print $2}')
SVC_FILE=/usr/local/etc/nginx/$SVC
USER_INC=$(grep -o 'include [^;]*user\.conf' "$SVC_FILE" 2>/dev/null | head -1 | awk '{print $2}')
echo "== vhost: $VHOST"; echo "== service: $SVC_FILE"; echo "== user include: $USER_INC"
[ -n "$USER_INC" ] || { echo "user.conf 자리를 찾지 못했다 — 바꾼 것 없음"; exit 1; }
TARGET="$(dirname "$USER_INC")/user.conf.neowave"
mkdir -p "$(dirname "$TARGET")"
cat > "$TARGET" <<'NGX'
# neowave-ui (ui.xplay.kr) — gzip. 다시 만들려면 apps/gallery/scripts/nas-nginx-gzip.sh
gzip on;
gzip_vary on;
gzip_comp_level 5;
gzip_min_length 1024;
gzip_types text/css application/javascript text/javascript application/json image/svg+xml text/plain;
NGX
echo "== wrote $TARGET"
if nginx -t; then
  (synosystemctl reload nginx || nginx -s reload) && echo "== reloaded"
else
  rm -f "$TARGET"; echo "== nginx -t 실패 — $TARGET 삭제, 바꾼 것 없음"; exit 1
fi
