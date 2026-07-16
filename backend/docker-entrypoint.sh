#!/bin/sh
set -eu

node dist/src/provision.js

export DB_USER="$APP_DB_USER"
export DB_PASSWORD="$APP_DB_PASSWORD"
unset APP_DB_PASSWORD POSTGRES_PASSWORD DATABASE_URL

exec node dist/src/server.js
