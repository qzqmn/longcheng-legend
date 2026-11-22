#!/bin/sh
# 每日備份遊戲數據庫(VPS cron 範例)
# crontab -e 加入: 0 4 * * * /opt/longcheng-legend/scripts/backup.sh
set -e
DATA_DIR="${DATA_DIR:-/opt/longcheng-legend/data}"
BACKUP_DIR="${BACKUP_DIR:-/opt/longcheng-legend/backups}"
KEEP_DAYS=14
mkdir -p "$BACKUP_DIR"
TS=$(date +%Y%m%d_%H%M%S)
# 安全備份:先 checkpoint 再複製
if command -v sqlite3 >/dev/null 2>&1; then
  sqlite3 "$DATA_DIR/game.db" ".backup '$BACKUP_DIR/game_$TS.db'"
else
  cp "$DATA_DIR/game.db" "$BACKUP_DIR/game_$TS.db"
fi
gzip -f "$BACKUP_DIR/game_$TS.db"
find "$BACKUP_DIR" -name '*.db.gz' -mtime +$KEEP_DAYS -delete
echo "[$(date)] backup done: game_$TS.db.gz"
