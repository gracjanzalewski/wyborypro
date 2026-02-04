FROM oven/bun:1.2.2-slim AS builder

WORKDIR /app

COPY package.json bun.lockb* ./

COPY shared ./shared
COPY frontend ./frontend
COPY backend ./backend

RUN bun install

RUN bun run --filter @wyborypro/frontend build

FROM nginx:alpine

COPY --from=builder /app/frontend/dist /usr/share/nginx/html

COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
