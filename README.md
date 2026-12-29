# Капучино Падел

Гра 2 на 2 для телефона: лобі на 4 або 8 гравців, прокачка між раундами. Можна грати з друзями за посиланням або проти ботів.

- `public/index.html` – екрани, малюнки, керування
- `public/engine.js` – фізика й матч, без графіки
- `public/cup.js` – правила Американо й прокачка, без графіки

- `public/net.js` – матч із друзями на телефоні: згладжування, годинник, перепідключення
- `src/arena.js` – матч на сервері, до 4 живих гравців
- `src/room.js` – лобі, прокачка, раунди
- `src/worker.js` – Cloudflare, кожне лобі у своєму Durable Object

Тести: `node test/schedule.js` і `node test/room.js`, `node test/swipe.js`, `node test/glass.js`, `node test/mesh.js`, `node test/serve.js`, `node test/rules.js`.
Вигляд: `public/look.js` (камера, гравці), фон зали `public/arena-blue.webp` і `arena-red.webp` малює `python3 art/arena.py`.

Локально: `npx wrangler dev`. Кожен push у `main` викладається на Cloudflare.

## 0.7.0: гравці з 3D-фігурок, нові пропорції, тренування

- Гравці в грі: кадри `public/men/*.webp`, зняті з 3D-фігурок. Щоб перезняти: `NM=<node_modules з three та esbuild> python3 art/3d/build.py`.
- Скло 3 м, із сіткою 4 м, як на справжньому корті (`art/arena.js` і `public/look.js` мають однакові F, G, M та розтяг висоти 1.35).
- Тренування: `ALL`, `drill`, `tutorPace`, `tutorEvent` у `public/index.html`; тай-брейк це `new Court.Match({ tie: true, to: 7, score: [5, 5] })`.
- Гравці й м'яч малюються на двох шарах canvas (`Look.layer`), корт, сітка й написи лишаються в SVG під ними, між ними і над ними.
- Подача, що після відскоку торкнулась бокової сітки, це помилка: перша дає другу спробу, друга віддає очко (`Match.ended`).

## 0.8.0: гра в 3D

- Правила й керування одні для обох виглядів. 3D малює `public/3d.js` (джерело `art/3d/view.js`), 2D малює `public/look.js`. Перемикач «Вигляд» у налаштуваннях; без WebGL або на дуже повільному телефоні гра сама переходить у 2D.
- Уся гра звертається до точок через `pr` (метри → екран) та `inv` (екран → метри) в `public/index.html`; у 3D їх рахує камера (`project`, `floorAt`).
- `View3D` сам знижує чіткість і вимикає тіні, якщо кадри довші за 21 мс (`LEVELS`).
- Зібрати: `python3 art/3d/build.py`, картинка головного екрана: `python3 art/3d/home.py`.
