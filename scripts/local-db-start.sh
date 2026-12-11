#!/usr/bin/env bash
# Liga a instância MariaDB local (própria, sem root) usada em desenvolvimento.
set -euo pipefail

BASE="${HOME}/.local/share/kamatambu-mariadb"
DATA="$BASE/data"
SOCK="$BASE/run/mysqld.sock"
PID="$BASE/run/mysqld.pid"

if [ ! -d "$DATA/mysql" ]; then
  echo "A base de dados local ainda não foi inicializada."
  echo "Corre primeiro:"
  echo "  mariadb-install-db --datadir=\"$DATA\" --auth-root-authentication-method=normal --skip-test-db"
  exit 1
fi

mkdir -p "$BASE/run"

if [ -f "$PID" ] && kill -0 "$(cat "$PID")" 2>/dev/null; then
  echo "A base de dados local já está a correr (pid $(cat "$PID"))."
  exit 0
fi

nohup mariadbd \
  --datadir="$DATA" \
  --socket="$SOCK" \
  --port=3307 \
  --bind-address=127.0.0.1 \
  --pid-file="$PID" \
  --skip-name-resolve \
  --log-error="$BASE/run/error.log" \
  >/dev/null 2>&1 &

sleep 3
if mariadb-admin --socket="$SOCK" -u root ping >/dev/null 2>&1; then
  echo "Base de dados local ligada em 127.0.0.1:3307."
else
  echo "Não consegui ligar a base de dados. Vê o log:"
  echo "  $BASE/run/error.log"
  exit 1
fi
