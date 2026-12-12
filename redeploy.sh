#!/usr/bin/env sh
set -e

cd /Volume1/public/docker/utopia
mkdir -p /Volume1/public/docker/utopia/data

for f in server.py utopia_game.html utopia_terrain_sprites.js utopia_fleet_ai.js utopia_advisor_ui.js utopia_sound.js utopia_help.js utopia_saves_ui.js utopia_settings_ui.js; do
  if [ ! -f "$f" ]; then
    echo "ERROR: $f not found in$(pwd)"
    exit 1
  fi
done

cp -f utopia_game.html utopia_game.html.bak

docker build --no-cache -t utopia-game:latest -f - . <<'DOCKERFILE'
FROM python:3.12-alpine
WORKDIR /app
COPY server.py /app/server.py
COPY utopia_game.html /app/utopia_game.html
COPY utopia_*.js /app/
EXPOSE 80
CMD ["python3", "/app/server.py"]
DOCKERFILE

docker rm -f utopia-island-sovereignty >/dev/null 2>&1 || true
docker run -d \
  --name utopia-island-sovereignty \
  --restart unless-stopped \
  -p 8187:80 \
  -v /Volume1/public/docker/utopia/data:/data \
  utopia-game:latest

echo "Deployed utopia-island-sovereignty (SQLite enabled) on port 8187"

mkdir -p /Volume1/MNPpc/Utopia && cp -f /Volume1/public/docker/utopia/*.html /Volume1/public/docker/utopia/utopia_*.js /Volume1/public/docker/utopia/server.py /Volume1/MNPpc/Utopia/ 2>/dev/null || echo "Warning: could not mirror files to /Volume1/MNPpc/Utopia"
