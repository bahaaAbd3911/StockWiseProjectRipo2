# StockWise: Front End

The website of StockWise: the shop, the store's admin panel and the platform
console. Built with **React** and **Vite**, in English and Arabic.

## Run it

**Easiest (Windows):** double-click `Start StockWise.cmd` in the main folder.
It starts everything and opens the browser.

**By hand:** start the [backend](../backend/README.md) first, then:

```
cd Front-End
npm install
npm run dev
```

Open http://localhost:5173.

| Page | Address |
|---|---|
| Shop | http://localhost:5173 |
| Store admin panel | http://localhost:5173/admin |

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | starts the website for development |
| `npm run build` | makes the final version in `dist/` |
| `npm test` | runs the tests |
| `npm run lint` | checks the code for mistakes |

## Folders (inside `src`)

| Folder | What is in it |
|---|---|
| `Pages/` | the screens: `client` (shop), `admin`, `account`, `platform` |
| `components/` | the parts the screens are built from |
| `api/` | every call to the backend |
| `context/` | shared data: login, language, theme, cart, products |
| `hooks/`, `utils/` | small helpers |
| `data/`, `constants/` | default texts and fixed lists |

## Good to know

- Every text is written in both languages: `tr("English", "عربي")`.
- Only the files in `api/` talk to the backend. Pages never call it directly.
- Prices and totals always come from the backend.
- The demo products and photos come from Amazon.com's Amazon Berkeley Objects dataset (CC BY 4.0). Keep the credit on the Terms page.
