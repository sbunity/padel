# Капучино Падел

Гра 2 на 2 для телефона: лобі на 4 або 8 гравців, прокачка між раундами. Можна грати з друзями за посиланням або проти ботів.

- `public/index.html` – екрани, малюнки, керування
- `public/engine.js` – фізика й матч, без графіки
- `public/cup.js` – правила Американо й прокачка, без графіки

- `public/net.js` – матч із друзями на телефоні: згладжування, годинник, перепідключення
- `src/arena.js` – матч на сервері, до 4 живих гравців
- `src/room.js` – лобі, прокачка, раунди
- `src/worker.js` – Cloudflare, кожне лобі у своєму Durable Object

Тести: `node test/schedule.js` і `node test/room.js`, `node test/swipe.js`, `node test/glass.js`, `node test/mesh.js`, `node test/serve.js`, `node test/rules.js`, `node test/volley.js`, `node test/sound.js`.
Вигляд: `public/look.js` (камера, гравці), фон зали `public/arena-blue.webp` малює `python3 art/arena.py`.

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
- 0.9.0: оформлення корту описане в `public/court.js` (кольори, покриття, сітки, лінії, готові набори). Щоб додати варіант, допиши рядок у список і, для нової текстури чи сітки, малювання в `art/3d/view.js` та `public/look.js`. Нові варіанти додавай у кінець: коди збережених турнірів це номери.
- Таблички з іменем того, хто забив: `plates` у `art/3d/view.js`.
- 0.9.1: біля сітки зараховуємо свайп до 0,5 с раніше за удар суперника (`early` в `public/index.html`) і запізнілий на 0,24 с гри (`late` у `public/engine.js`, на сервері `LATE` в `src/arena.js`).
- 0.10.0: звук. `public/synth.js` обчислює всі звуки й музику у фоновому потоці, `public/sound.js` програє. Послухати кожен окремо: `node test/sound.js папка` запише wav-файли.
- 0.10.1: нова музика й живі оплески (`public/snd/*.mp3`), синтетичні музика, оплески й гомін прибрані. Музика `art/sound/music.py` (варіант m4), оплески `art/sound/crowd.py` із записів CC0 на freesound.org: cheer = 221567 (AlaskaRobotics), clap = 138114 (snakebarney), crowd = 25292 (freesound).
- 0.11.0: кільце сили навколо гравця під час свайпу (`power()` в index.html; 3D: `powT/powF/powK` у view.js). Межі ударів `SOFT` і `HIGH` мають збігатися з `swipeAim()`.
- 0.11.1: якість 3D (`art/3d/quality.js`) не падає від разових заминок, сама повертається вгору й не опускається нижче 1.25. Перевірка: `node test/quality.mjs`.
- 0.12.0: параметри турніру `gift` (очок на старті: 0, 4, 5, 10, 15) і `gain` (після раунду: 0, 1, 2, 3, 5), списки в `public/cup.js`.
