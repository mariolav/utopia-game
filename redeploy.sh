#!/usr/bin/env sh
set -e

cd /Volume1/public/docker/utopia
mkdir -p /Volume1/public/docker/utopia/data

for f in server.py index.html utopia_game.html js/utopia_island_map.js js/utopia_terrain_sprites.js js/utopia_fleet_ai.js js/utopia_advisor_ui.js js/utopia_sound.js js/utopia_help.js js/utopia_saves_ui.js js/utopia_settings_ui.js assets/utopia_island.webp; do
  if [ ! -f "$f" ]; then
    echo "ERROR: $f not found in $(pwd)"
    exit 1
  fi
done

cp -f index.html index.html.bak

docker build --no-cache -t utopia-game:latest -f - . <<'DOCKERFILE'
FROM python:3.12-alpine
WORKDIR /app
COPY server.py /app/server.py
COPY index.html /app/index.html
COPY utopia_game.html /app/utopia_game.html
COPY utopia_annual_report.html /app/utopia_annual_report.html
COPY js/ /app/js/
COPY assets/ /app/assets/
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

mkdir -p /Volume1/MNPpc/Utopia/js /Volume1/MNPpc/Utopia/assets && \
  cp -f /Volume1/public/docker/utopia/*.html /Volume1/public/docker/utopia/server.py /Volume1/MNPpc/Utopia/ && \
  cp -f /Volume1/public/docker/utopia/js/*.js /Volume1/MNPpc/Utopia/js/ && \
  cp -f /Volume1/public/docker/utopia/assets/* /Volume1/MNPpc/Utopia/assets/ || \
  echo "Warning: could not mirror files to /Volume1/MNPpc/Utopia"
