# Падел Американо

Гра 2 на 2 для телефона: лобі на 4 або 8 гравців, прокачка між раундами. Можна грати з друзями за посиланням або проти ботів.

- `public/index.html` – екрани, малюнки, керування
- `public/engine.js` – фізика й матч, без графіки
- `public/cup.js` – правила Американо й прокачка, без графіки

- `public/net.js` – матч із друзями на телефоні: згладжування, годинник, перепідключення
- `src/arena.js` – матч на сервері, до 4 живих гравців
- `src/room.js` – лобі, прокачка, раунди
- `src/worker.js` – Cloudflare, кожне лобі у своєму Durable Object

Тести: `node test/schedule.js` і `node test/room.js`, `node test/swipe.js`, `node test/glass.js`, `node test/mesh.js`, `node test/serve.js`.
Вигляд: `public/look.js` (камера, гравці), фон зали `public/arena.webp` малює `python3 art/arena.py`.

Локально: `npx wrangler dev`. Кожен push у `main` викладається на Cloudflare.
