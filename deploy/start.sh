#!/bin/sh
set -eu

case "${PORT:-10000}" in
  *[!0-9]*|'') echo 'Invalid PORT' >&2; exit 1 ;;
esac
sed "s/__PORT__/${PORT:-10000}/g" /app/nginx.conf.template > /etc/nginx/conf.d/nordic.conf
nginx -t
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 &
exec nginx -g 'daemon off;'
