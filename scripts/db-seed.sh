#!/usr/bin/env bash
set -euo pipefail

seed_file() {
  docker compose exec -T mysql sh -c \
    'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot "$MYSQL_DATABASE"' \
    < "$1"
}

seed_file database/population_age_groups.sql
seed_file database/population_literacy_education.sql
seed_file database/profilkes_indicators_batch1.sql
seed_file database/profilkes_indicators_batch2.sql
seed_file database/profilkes_indicators_batch3a.sql

echo "Database seed selesai."
