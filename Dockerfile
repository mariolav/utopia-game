FROM python:3.12-alpine
WORKDIR /app
COPY server.py /app/server.py
COPY utopia_game.html /app/utopia_game.html
COPY utopia_*.js /app/
EXPOSE 80
CMD ["python3", "/app/server.py"]
