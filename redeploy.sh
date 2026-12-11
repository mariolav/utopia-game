#!/usr/bin/env sh
set -e

cd /Volume1/public/docker/utopia

for f in utopia_game.html utopia_terrain_sprites.js utopia_fleet_ai.js utopia_advisor_ui.js utopia_sound.js utopia_help.js; do
  if [ ! -f "$f" ]; then
    echo "ERROR: $f not found in $(pwd)"
    exit 1
  fi
done

cp -f utopia_game.html utopia_game.html.bak

docker build --no-cache -t utopia-game:latest -f - . <<'DOCKERFILE'
FROM nginx:alpine
RUN rm -rf /usr/share/nginx/html/*
COPY utopia_game.html /usr/share/nginx/html/index.html
COPY utopia_fleet_ai.js /usr/share/nginx/html/utopia_fleet_ai.js
COPY utopia_advisor_ui.js /usr/share/nginx/html/utopia_advisor_ui.js
COPY utopia_sound.js /usr/share/nginx/html/utopia_sound.js
COPY utopia_help.js /usr/share/nginx/html/utopia_help.js
COPY utopia_terrain_sprites.js /usr/share/nginx/html/utopia_terrain_sprites.js
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
DOCKERFILE

docker rm -f utopia-island-sovereignty >/dev/null 2>&1 || true
docker run -d \
  --name utopia-island-sovereignty \
  --restart unless-stopped \
  -p 8187:80 \
  utopia-game:latest

echo "Deployed utopia-island-sovereignty on port 8187"

mkdir -p /Volume1/MNPpc/Utopia && cp -f /Volume1/public/docker/utopia/*.html /Volume1/public/docker/utopia/utopia_*.js /Volume1/MNPpc/Utopia/ 2>/dev/null || echo "Warning: could not mirror files to /Volume1/MNPpc/Utopia"
