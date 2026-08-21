#!/bin/bash
# To run daily via cron: 0 2 * * * /path/to/backup.sh
BACKUP_DIR="/var/backups/mongodb"
DATE=$(date +%Y-%m-%d_%H-%M-%S)
mkdir -p $BACKUP_DIR
mongodump --uri="mongodb://localhost:27017/sem-pos" --out="$BACKUP_DIR/$DATE"
# Keep only last 7 days of backups
find $BACKUP_DIR/* -type d -ctime +7 -exec rm -rf {} +
echo "Backup completed: $DATE"
