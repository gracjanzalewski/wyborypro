# WyboryPro

System do generowania grafik i animacji dla sondaży wyborczych.

## Technologie

- Runtime: Bun
- Backend: Hono
- Frontend: React + Vite + TailwindCSS
- Baza danych: SQLite + Drizzle ORM
- Grafika: @napi-rs/canvas + Sharp
- Wideo: FFmpeg

## Wymagania

- Bun 1.2+
- FFmpeg (wymagany do generowania animacji wideo)

## Instalacja

1. Zainstaluj zależności:
   ```bash
   bun install
   ```

2. Skonfiguruj bazę danych (migracje i dane początkowe):
   ```bash
   bun run db:migrate
   bun run db:seed
   ```

## Uruchamianie

Tryb deweloperski (uruchamia jednocześnie backend i frontend):
```bash
bun run dev
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000

## Docker

Aby uruchomić całość w kontenerach:

```bash
docker-compose up --build
```

## Funkcje

- Zarządzanie bazą sondaży, partii i sondażowni
- Generowanie statycznych wykresów słupkowych i kołowych (PNG/WebP)
- Generowanie animowanych wykresów słupkowych z parametrami czasu i klatkarzu (MP4/WebM)
- Stylistyka neobrutalistyczna
- REST API do integracji zewnętrznych
