#!/bin/sh
# Runs the accounts migration and its access rules on a throwaway local Postgres (needs postgresql and pg_virtualenv).
cd "$(dirname "$0")/.." || exit 1
exec pg_virtualenv psql -q -o /dev/null -v ON_ERROR_STOP=1 -f test/db/stub.sql -f supabase/migrations/20261226000000_lanebreakers_accounts.sql -f test/db/rules.sql
