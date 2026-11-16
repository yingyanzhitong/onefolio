#!/bin/sh
set -eu
directory=/opt/onefolio/deploy/data-platform
for name in health wal base; do
  install -m 0644 "$directory/onefolio-data-$name.service" /etc/systemd/system/
  install -m 0644 "$directory/onefolio-data-$name.timer" /etc/systemd/system/
done
systemctl daemon-reload
systemctl enable --now onefolio-data-health.timer onefolio-data-wal.timer onefolio-data-base.timer
