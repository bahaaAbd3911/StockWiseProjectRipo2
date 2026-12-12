# 14. Store admin features

Store admins work under `/admin` on their store's own address. The sidebar
holds these pages:

| Page | What it does | Details |
|---|---|---|
| Dashboard | the overview below | 14.1 |
| Products | create, edit, deactivate; images, colors, stock | [08](08-catalog-and-uploads.md) |
| Categories | names, icons, on/off | [08](08-catalog-and-uploads.md) |
| Orders | list, filter, change status, payment collected, private note, print invoice / packing slip, CSV export | [10](10-cart-checkout-orders.md), 14.5 |
| Users | user management, CSV export of customers | 14.2, 14.5 |
| Coupons | codes, limits, usage | [09](09-prices-offers-coupons-bundles.md) |
| Offers | timed price cuts | [09](09-prices-offers-coupons-bundles.md) |
| Bundles | product sets | [09](09-prices-offers-coupons-bundles.md) |
| Customer Debts | credit limits, payments, statements | [11](11-pay-later-and-debts.md) |
| Waiting List | who waits for what | [12](12-reviews-favorites-addresses-waiting-list.md) |
| Emails | whether emails go out; retry or cancel them | [13](13-emails.md) |
| Store Settings | the store's look and content, and shipping fees | 14.3, [10](10-cart-checkout-orders.md) |
| Domains | custom domains | 14.4 |

## 14.1 The dashboard

`GET /api/admin/dashboard?days=30` (1–366) returns everything in one call:

| Section | Contents |
|---|---|
| `today`, `period`, `previous_period` | orders, revenue, average order, items sold (bundle contents included), coupon discounts, cancelled orders, new customers; the previous period has the same length, for "+12% vs last month" |
| `sales_by_day` | one entry per day, days without orders included (ready for a chart) |
| `payment_methods` | orders and revenue for cash and pay later |
| `orders_by_status` | all orders right now |
| `best_sellers` | top 10 products by units (alone + inside bundles) |
| `low_stock` | active products at or below `LOW_STOCK_THRESHOLD` (5), with how many customers wait for each |
| `debts` | total owed, customers owing, customers over their limit, payments in the period |
| `waiting_list` | the most-requested out-of-stock products |
| `top_coupons` | the codes used most, with the discount given |
| `customers` | active, unconfirmed, new, ordering in the period |

**Revenue** means the value of orders placed (after coupons) and not
cancelled: booked sales, whether paid, owed or still to be collected.

How the numbers are kept honest:

- **Days follow the store's clock** (`STORE_TIMEZONE`, default
  `Asia/Amman`): "today" starts at midnight in Amman, not at midnight UTC.
- **All numbers come from one database snapshot** (a read-only REPEATABLE
  READ transaction), so they agree with each other even while orders arrive.

## 14.2 User management

Admins list and search users (with orders count and total spent), create,
edit and deactivate them, and open one user's page (orders and favorites).

A store has two staff roles:

| Role | Can do |
|---|---|
| `admin` | the whole admin panel (products, categories, orders, sales, debts, waiting list, emails, exports) and **customer** accounts |
| `super_admin` (store owner) | everything an admin can, plus **staff accounts** (create, promote, demote, delete admins and super admins), **store settings** and **domains** |

The platform's new-store invite creates the store's first account as
`super_admin`. Migration 000012 made each existing store's oldest active
admin its super admin.

The safety rules:

- **Only a super admin manages staff.** A plain admin gets 403 when the
  account is, or would become, an admin or super admin. The admin panel
  hides those buttons and the Store Settings and Domains pages.
- **Nobody can change their own role or deactivate or delete themselves**,
  so nobody locks themselves out by mistake.
- **The last active super admin can never be removed or demoted**, so a
  store always has an owner.
- Deleting a user with orders deactivates them instead, because orders
  refer to them.
- A new password, a role change or a deactivation logs that user out
  everywhere.
- Accounts created by an admin count as email-confirmed.

## 14.3 Store look and content (store customization)

Each store has one settings row:

- **name**;
- **logo**: an uploaded image, a data URL up to 1 MB, or an http(s) URL;
- **theme colors** for light and dark mode;
- **page content**:
  - up to 8 **feature tiles** (icon + texts), shown on the loading screen;
  - the **footer**: tagline, copyright, social links.

The shop used to show a picture banner on the home and products pages,
edited here too. The home page now opens with the featured products
slider, and the banners were removed from the shop and from this page
(2026-12-08). The backend still accepts and validates `content.hero` and
`content.productsBanner` (and banner image uploads), so older saved
settings keep working; nothing displays them.

**Empty fields keep the template's original texts**
(`src/data/storeContent.js`), so a new store looks complete from the first
second and an admin changes only what they want.

**One set of components renders every store** from these settings: nothing
in the code is specific to one store. The colors are applied as CSS
variables, so the whole theme changes without touching any component.

**Validation** stops a store from injecting anything into its pages:

- image URLs must be http(s) or uploaded;
- icons must be Font Awesome class names;
- social links must be one of the known networks;
- colors must be hex colors.

Replacing an uploaded image deletes the old file.

The same page has a **Shipping** card: the standard fee, cities with their
own fee (picked from the checkout's city list, so the names always match),
and "free shipping from". "Reset to default" resets the look only and keeps
the shipping fees. The rules are in [10-cart-checkout-orders.md](10-cart-checkout-orders.md) §10.3.

## 14.4 Custom domains

The Domains page:

1. Add a domain.
2. The page shows the two DNS records to create:
   - `TXT _stockwise-verify.<domain>` with the token;
   - `CNAME <domain> → <store>.<platform domain>`.

   For a root domain without `www`, use an ALIAS/ANAME record or the
   server's IP address instead of the CNAME.
3. Press **Verify**.
4. Once verified, make it the **main address**, which is used in emails.

How verification and certificates work, and why: [05-multi-tenancy.md](05-multi-tenancy.md).

## 14.5 Order notes, invoices and CSV exports

**Delivery dates (cash on delivery).** At checkout the customer picks a
delivery option: *Standard Delivery*, or *Cash On Delivery* with a range of
days to receive the order. The range must start at least 4 days after the
order date and end at most 90 days after it (store time zone). It is stored
in `orders.delivery_option`, `delivery_date_from` and `delivery_date_to`
(migration 000014). Admins can change the range in the order window
(`PUT /api/admin/orders/{id}/delivery`) under the same rule, until the
order is delivered or cancelled.

**Private order notes.** Each order has one note for the store's team, for
example "deliver after 5 pm" or "gift wrap". It's edited in the order window
(`PUT /api/admin/orders/{id}/note`, at most 2000 characters; empty clears
it) and stored in `orders.admin_note` (migration 000011).

- **Only the admin endpoints read that column.** The customer endpoints
  never select it, so the note cannot reach a customer; a test checks this.
- **The date of the last change is kept**, and shown under the note.

**Invoice and packing slip.** `/invoice/{order id}` is a plain, printable
page:

- the store's name and logo;
- the customer and delivery address;
- the payment method and status;
- every item;
- subtotal, coupon, shipping and total.

It has a Print button, and on paper the page shows no buttons and no
colours. Who can open which invoice:

- **Customers** open it from their order details (the "Invoice" link) and
  only ever get their own orders, because the backend decides.
- **Admins** open it from the order window ("Print invoice / packing slip",
  `?view=admin`). It then also shows the private note, so the same page
  works as a packing slip.

**CSV exports.** The backend builds the files:

- `GET /api/admin/exports/orders.csv`, with `?from=&to=` (YYYY-MM-DD, both
  days included, store time), `&status=` and `&payment_method=`;
- `GET /api/admin/exports/customers.csv`.

The Orders page's **Export** button applies the page's status, payment and
date filters; the free-text search is not applied. Users has an **Export
customers** button.

How the files are built, and why:

| Detail | Why |
|---|---|
| UTF-8 with a byte-order mark | Excel shows Arabic correctly |
| Dates in the store's time zone | "28 Nov" means the store's 28 Nov |
| Every matching row, generated by the backend | the file is complete, not just the page on screen |
| Text starting with `=`, `+`, `-`, `@` gets a leading `'` | a customer named `=HYPERLINK(...)` must not become a formula on the admin's computer ("CSV injection") |
| `Cache-Control: no-store` | customer data is never kept in a cache |

- **Orders columns:** date, status, payment, customer, address, the items
  ("Kettle x2; Desk set x1"), units, subtotal, discount, coupon, shipping,
  total.
- **Customers columns:** contact details, role, active, email confirmed,
  joined, orders, total spent, credit limit, what they owe.

