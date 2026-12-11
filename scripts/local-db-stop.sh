#!/usr/bin/env bash
# Desliga a instância MariaDB local de desenvolvimento.
set -euo pipefail

BASE="${HOME}/.local/share/kamatambu-mariadb"
SOCK="$BASE/run/mysqld.sock"
PID="$BASE/run/mysqld.pid"

if [ -f "$PID" ] && kill -0 "$(cat "$PID")" 2>/dev/null; then
  mariadb-admin --socket="$SOCK" -u root shutdown
  echo "Base de dados local desligada."
else
  echo "A base de dados local não está a correr."
fi
