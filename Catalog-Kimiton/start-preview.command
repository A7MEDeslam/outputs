#!/bin/bash
# Double-click this file to open the Kimiton catalog and dashboard from a local server.
# The catalog loads its data with fetch(), which browsers block on file://.
cd "$(dirname "$0")" || exit 1
echo "Kimiton catalog running at http://localhost:8000 — close this window to stop."
( sleep 1; open "http://localhost:8000/admin/" ) &
python3 local-server.py
