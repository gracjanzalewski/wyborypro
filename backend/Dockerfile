FROM oven/bun:1.2.2-slim

RUN apt-get update && apt-get install -y \
    ffmpeg \
    fonts-liberation \
    fontconfig \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json bun.lockb* ./

COPY shared ./shared
COPY backend ./backend
COPY frontend ./frontend

RUN bun install

RUN rm -rf /app/backend/node_modules && ln -s /app/node_modules /app/backend/node_modules

EXPOSE 8000

CMD ["bun", "run", "backend/src/index.ts"]
