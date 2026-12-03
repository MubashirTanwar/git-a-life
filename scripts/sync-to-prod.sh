#!/usr/bin/env bash
# Copy computed wraps + opt-outs from the local Docker Postgres into production (Neon).
# Upserts, so it is safe to re-run. Needs PROD_DATABASE_URL_UNPOOLED in .env.local.
# Skips compute_log (hashed IPs) and share_events (local test clicks).
set -euo pipefail
cd "$(dirname "$0")/.."
set -a; . ./.env.local; set +a
: "${PROD_DATABASE_URL_UNPOOLED:?set PROD_DATABASE_URL_UNPOOLED in .env.local}"

TARGET="$PROD_DATABASE_URL_UNPOOLED"
host=$(python3 -c 'import sys,urllib.parse;print(urllib.parse.urlparse(sys.argv[1]).hostname)' "$TARGET")
# Some networks' DNS refuses *.neon.tech: fall back to a public resolver (TLS still uses the real hostname).
if ! python3 -c 'import socket,sys;socket.gethostbyname(sys.argv[1])' "$host" 2>/dev/null; then
  ip=$(dig +short @1.1.1.1 "$host" | grep -E '^[0-9.]+$' | head -1)
  sep=$([[ "$TARGET" == *\?* ]] && echo "&" || echo "?")
  TARGET="$TARGET${sep}hostaddr=$ip"
  echo "local DNS can't resolve $host, using $ip"
fi

tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
for t in wraps optouts; do
  docker compose exec -T db psql -U wrapped -d gitwrapped -qAt -c "\copy (select * from $t) to stdout with (format csv)" > "$tmp/$t.csv"
done
cols() { docker compose exec -T db psql -U wrapped -d gitwrapped -At -c "select string_agg(quote_ident(column_name), ',' order by ordinal_position) from information_schema.columns where table_name='$1'"; }
set_list() { docker compose exec -T db psql -U wrapped -d gitwrapped -At -c "select string_agg(quote_ident(column_name)||'=excluded.'||quote_ident(column_name), ',' order by ordinal_position) from information_schema.columns where table_name='$1' and column_name not in ($2)"; }

psql "$TARGET" -v ON_ERROR_STOP=1 -q <<SQL
begin;
create temp table w (like wraps) on commit drop;
create temp table o (like optouts) on commit drop;
\copy w from '$tmp/wraps.csv' with (format csv)
\copy o from '$tmp/optouts.csv' with (format csv)
insert into optouts select * from o on conflict (login_lc) do nothing;
-- newer local computations win; never overwrite a prod row that is more recent
-- referrals are earned in production only: new rows start at 0
update w set referrals = 0, ref_by = null;
insert into wraps ($(cols wraps)) select $(cols wraps) from w
  where not exists (select 1 from optouts x where x.login_lc = w.login_lc)
  on conflict (login_lc, year) do update set $(set_list wraps "'login_lc','year','referrals','ref_by'")
  where wraps.computed_at is null or excluded.computed_at > wraps.computed_at;
delete from wraps using optouts where wraps.login_lc = optouts.login_lc;
commit;
SQL
echo "prod now has $(psql "$TARGET" -At -c 'select count(*) from wraps') wraps"
