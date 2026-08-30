# Der Wort-Miner 🎮

Статична Telegram Mini App / Vercel-ready версія гри.

## Структура
- `index.html` — єдина HTML-точка входу
- `css/main.css` — весь UI
- `js/app.js` — механіки гри
- `js/data.js` — словник
- `data/words.json` — джерело даних для розширення словника

## Що вже працює
- вибір німецького слова як героя;
- рівень, XP, HP, ATK;
- Speech Synthesis німецькою;
- рулетка бафів на 3 секунди;
- 5 бафів, включно з TITAN;
- аркадна шахта на Canvas;
- клік/тап по блоках;
- HP, глибина, комбо, руди;
- біоми за глибиною;
- монети;
- постійні апгрейди;
- прогрес кожного слова;
- LocalStorage;
- Telegram WebApp `ready()` / `expand()`;
- адаптивний mobile-first UI.

## Vercel
Просто завантаж папку в GitHub і створи Vercel Project з репозиторію.
Build command не потрібна. Output directory — корінь проєкту.

Або через Vercel CLI:
`vercel`

## Telegram
У BotFather створи Web App URL, який вказує на твій Vercel deployment.
Ніякого backend для цієї версії не потрібно.

## Важливо
Це frontend-only MVP. Прогрес зберігається в браузері/Telegram WebView через LocalStorage.
Для глобального акаунта, рейтингу, синхронізації між пристроями, PvP та серверних покупок потрібен backend.
