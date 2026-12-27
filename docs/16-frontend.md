# 16. The frontend (React)

## 16.1 Structure of `Front-End/src`

| Folder | Role |
|---|---|
| `main.jsx` | entry point: on the platform admin host it shows the platform console, anywhere else the shop |
| `App.jsx` | the shop's routes: `/client/*`, `/admin/*`, sign in/up, account pages, email-link forwards |
| `api/` | **the only place that talks to the backend** (16.2) |
| `context/` | app-wide state (16.3) |
| `hooks/` | reusable logic: `useLang` (language + `tr(en, ar)`), `useToast`, `useApiAction` (busy + toasts), `useShop`, `useCatalog`, `useStoreContent`, `useStoreTheme`, `usePagination`, `useFilters` ... |
| `layouts/` | `ClientLayout` (shop routes, the "confirm your email" banner), `AdminLayout` (sidebar, admin-only guard, admin theme) |
| `Pages/client/` | home, products, product details, cart, checkout, profile with tabs, favorites, orders, and `Sales/` (offers, bundles, my balance, waiting list) |
| `Pages/admin/` | dashboard, products, categories, orders, users, store settings (including shipping fees), domains, emails, and `Sales/` (coupons, offers, bundles, debts, waiting list) |
| `Pages/account/` | confirm email and reset password (opened from emails), `EmailLinks.jsx` (forwards email links), and `Invoice.jsx` (`/invoice/{id}`, printable, for customers and admins) |
| `Pages/platform/` | the platform console: login, stores, store form |
| `components/client`, `components/common` | shop building blocks: product cards, cart rows, coupon box, header, footer, search bar... |
| `components/admin/ui/` | the admin UI kit: Button, Card, Modal, ConfirmDialog, FormField, SelectInput, StatCard, StatusBadge, table classes... |
| `data/`, `constants/` | default texts (`storeContent.js`), settings defaults, tab and stage lists |
| `utils/` | `formatMoney`, `formatDate`, validation helpers |

## 16.2 The API layer

| File | Contents |
|---|---|
| `client.js` | `download(path)` saves a file the API generates (CSV exports) with the login token; `api(path, options)`: calls `/api` on the **same address**, adds the token, turns error bodies into an `ApiError` (`status`, `message`, `fields`, `retryAfter`), logs out on 401; `fetchAll` (every page of a long list, five requests at a time); `upload` (FormData) |
| `mappers.js` | converts backend objects (snake_case) into the shapes the components use, and back |
| `auth.js`, `catalog.js`, `shop.js`, `admin.js`, `domains.js`, `platform.js`, `sales.js` | one function per endpoint, grouped by area |

**Why mappers?** The components were written with their own field names
(`nameAr`, `count`, `image`...). Rewriting every component to the backend's
names would have touched the whole UI. Instead, `mappers.js` translates in
one place, and when the backend changes a field only the mapper changes.

**Why the same address (`/api`) instead of a separate API domain?**

- The backend decides the store from the host name.
- There is no CORS to configure.
- One build serves every store and custom domain.

In development, `vite.config.js` passes `/api` and `/uploads` to the Go
server and **keeps the host name** (`changeOrigin: false`), so
`ahmad.localhost:5173` reaches store `ahmad`.

## 16.3 App-wide state (contexts)

| Provider | Holds |
|---|---|
| `AuthProvider` | the session (user, token, sign in/out), language, theme, toast messages, profile tabs, checkout form |
| `StoreProvider` | this store's settings: name, logo, colors (applied as CSS variables), page content |
| `CatalogProvider` | products and categories; `reload()` after admin changes or orders. On the first load, `products` already holds the newest 100 while `status` is still `loading` |
| `ShopProvider` | the signed-in customer's cart (`cart` = product lines; `cartInfo` = bundle lines, coupon, subtotal, discount, shipping, total), favorites and orders, plus every cart action; `setShippingCity(city)` makes every later cart refresh estimate shipping for that city (the checkout calls it when the customer picks a city) |

All cart actions go through `ShopProvider`:

- products: add, update, remove;
- bundles: add, update, remove;
- the coupon: apply, remove.

Each action calls the API and then reloads the cart from the backend, so
the screen always shows the server's prices and totals.

## 16.4 The screens added for sales features

**Customers**

| Screen | Where |
|---|---|
| Coupon box, bundle lines, backend totals | cart page and checkout summary |
| Pay Later | checkout → payment step, only when the store allows it |
| Notify me | product page, when sold out |
| Offers | `/client/offers` (tag icon in the top bar) |
| Bundles | `/client/bundles` (boxes icon in the top bar) |
| My Balance | profile, fifth tab (index 4 in `PROFILE_TABS`) |
| Waiting List | profile, sixth tab (index 5); Log Out moved to index 6 |

**Store admins**: Coupons, Offers, Bundles, Customer Debts and Waiting List
in the sidebar.

They share some pieces:

- `Pages/admin/Sales/shared.jsx`: form pieces such as the date range,
  "applies to" scope, product picker, status badge and on/off switch;
- `salesUtils.js`: the list loader and the add/edit modal state, which
  shows the backend's field errors under the right inputs.

## 16.5 Home page, top bar and loading screen

**Home page, top to bottom:**

1. **Menu row** (`components/client/ShopMenu`), under the top bar:
   - **Categories**: a dropdown with every active category. A click opens
     the products page filtered to it.
   - **Recommendations**: a dropdown with up to six products for this
     shopper (see below).
   - **Offers** and **Bundles**: links to those pages.
   - The light/dark and language switches at the far end: right in English,
     left in Arabic.
2. **Video banner** (`components/client/VideoHero`), with *View All
   Products* and *Shop Best Sellers*.
3. **Featured products slider**
   (`components/client/FeaturedProducts`). Each slide is one product: its
   badges (Featured, -X%, New), name, description, price with the old price
   crossed out, and View product / Add to cart. You move through it with
   the arrows, by swiping (CSS scroll-snap), with the keyboard's arrow keys,
   or with the dots. It does not move by itself. The order comes from the
   backend (`sort=featured`, see [08](08-catalog-and-uploads.md)). With no
   products yet, nothing is shown there.
4. Featured categories.
5. Top rated products.
6. Latest products.

**How recommendations are chosen** (`utils/recommendations.js`, worked out
in the browser from data the shop already has):

- Every category earns points: 3 for each order that contains it, plus 1
  for each extra unit (at most 2); 2 for each favorite; 1 for each product
  in the cart. Cancelled orders don't count.
- Products are ranked by their category's share of the points. The rating
  and a current discount decide between similar products.
- Sold-out products, favorites and products in the cart are left out.
  Products bought before come after new ones.
- Signed-out visitors and customers without any history see the best rated
  products instead, and the dropdown says so.

Each section's **View All** (`components/client/ComponentHeader`, prop `to`)
clears old search filters and opens the products page: all products,
`?sort=rating` (best rated first) or `?sort=newest` (with the category tab
picked under Latest products, if any). The products page sorts by that
`sort` parameter; it shows no banner.

**Top bar** (`components/common/SearchBar`):

- **Layout:** three columns: the logo (the store name, "StockWise" when
  none is set) on the left; in the center a rounded search box with a
  magnifying glass (bordered, highlighted in the store color on focus)
  followed by the light/dark and Arabic/English switches; the buttons at
  the top right.
- **On the home page** the switches, Offers and Bundles are in the menu row
  instead (prop `withShopMenu`), so they are not shown twice.
- **Labels:** each button has a text label next to its icon: Offers,
  Bundles, Favorites, Cart, Admin (admins only), Sign in or Profile.
- **Arabic:** the row mirrors.
- **Under 1024 px wide:** logo, switches and buttons share the first row,
  the search box takes its own row, and the labels hide.
- **The settings bar** (`components/common/UserSettings`: sign in /
  account menu and the same two switches) is no longer shown on pages with
  the top bar. It remains on pages without one: sign in/up, account pages,
  the admin panel and the platform console. Both use
  `UserSettings/DisplayToggles.jsx` for the switches. Signing out from the
  shop: Profile → Log Out.

**Loading screen** (`/`, `Pages/LoadingPage`). It opens the shop as soon as
the first products have arrived: after 0.6 s at the earliest and 4 s at the
latest. It shows: logo, loading bar, and the
store's feature tiles (free shipping, payment, returns, support). The tiles
come from Store Settings → Content, or the defaults in `data/storeContent.js`.
They moved here from the home page, and always use the light colors, like
the rest of the loading screen.

## 16.6 Loading only what is needed

The admin panel and the platform console are loaded with `React.lazy`, only
when someone opens them. Shoppers no longer download them:

| | Before | After |
|---|---|---|
| main JavaScript file | 824 KB | 582 KB (182 KB gzipped) |
| admin panel | inside the main file | its own files, loaded on `/admin` |
| platform console | inside the main file | its own file, loaded on `admin.*` |

**Opening the shop.** Measured on 2026-12-27 with the 1,500-product
catalog in the cloud database and a production build, from opening `/` until
products are on screen:

| | Before | After |
|---|---|---|
| time | about 5.4 s | about 1.3 s |

- The loading screen used to wait 4 s every time. Now it waits for data.
- The catalog's 15 pages were requested one after another. Now five are
  requested at a time.
- The home page opens on the first page (the newest products). The rest of
  the catalog arrives in the background; the products page and *Top rated*
  wait for all of it.

## 16.7 Language, theme and direction

- `useLang()` gives `tr("English", "عربي")` and `isAr`. Every text is
  written in both languages next to each other.
- Arabic switches the layout to right-to-left.
- The dark theme is a class plus CSS variables. The store's own colors
  replace the defaults through `useStoreTheme`.

## 16.8 Checks

```
cd Front-End
npm test         # unit tests (the recommendation rules)
npm run lint     # ESLint, including React hook rules
npm run build    # production build into dist/
```
