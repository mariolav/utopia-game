FROM python:3.12-alpine
WORKDIR /app
COPY server.py /app/server.py
COPY index.html /app/index.html
COPY utopia_game.html /app/utopia_game.html
COPY utopia_annual_report.html /app/utopia_annual_report.html
COPY manifest.webmanifest /app/manifest.webmanifest
COPY sw.js /app/sw.js
COPY js/ /app/js/
COPY assets/ /app/assets/
EXPOSE 80
CMD ["python3", "/app/server.py"]
