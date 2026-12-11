FROM nginx:alpine
RUN rm -rf /usr/share/nginx/html/*
COPY utopia_game.html /usr/share/nginx/html/index.html
COPY utopia_terrain_sprites.js /usr/share/nginx/html/utopia_terrain_sprites.js
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
