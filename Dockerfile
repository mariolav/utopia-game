FROM nginx:alpine
RUN rm -rf /usr/share/nginx/html/*
COPY utopia_game.html /usr/share/nginx/html/index.html
COPY *.js /usr/share/nginx/html/
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
