#!/bin/sh
set -eu
source_path=$1
segment=$2
case "$segment" in *[!0-9A-Za-z.]*) exit 1;; esac
if [ -f "/wal-archive/$segment" ]; then
  cmp -s "$source_path" "/wal-archive/$segment"
  exit $?
fi
temporary=$(mktemp "/wal-archive/.${segment}.XXXXXXXX")
cp "$source_path" "$temporary"
chmod 0600 "$temporary"
sync -f "$temporary"
mv "$temporary" "/wal-archive/$segment"
sync -f /wal-archive
