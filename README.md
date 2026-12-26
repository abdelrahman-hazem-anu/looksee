# Looksee: a glasses shop

**[Open the shop](https://abdelrahman-hazem-anu.github.io/looksee/)**. It runs in your browser, for free. You get a copy of your own, so order what you like and change what you like. For the dashboard press "Sign in" and then "Owner"; there is no password.

[![The front page of Looksee](website/client/public/share.jpg)](https://abdelrahman-hazem-anu.github.io/looksee/)

An online glasses shop with accounts, orders and its own admin dashboard. It sells 28 pairs in 60 colours: everyday frames, sunglasses and ready-made reading glasses, also with your own prescription. Prices are in EGP and orders go to cities in Egypt. It is a class project: everything works, but nothing is really sold, sent or charged.

- **Colours.** Mint and black, with violet for whatever needs your eyes.
- **Effect.** Focus. On the front page the world is a little out of focus until you look through the glasses: the lenses are 3D glass that bends and sharpens what is behind them. A new page opens inside a lens that grows from where you clicked.
- Why it looks the way it does is in [`website/DESIGN.md`](website/DESIGN.md).

## Run it

You need **Node.js 22.13 or newer** (the LTS version from https://nodejs.org). No database program has to be installed: the shop keeps everything in one SQLite file, and SQLite is part of Node.js.

```
git clone https://github.com/abdelrahman-hazem-anu/looksee.git
cd looksee/website
npm install
npm start
```

The shop is then at http://localhost:3073 and its dashboard at http://localhost:3073/admin.

**Logins.** There are no passwords in this repository. The first start invents them and writes them to `website/logins.json` on your computer: one for each role (owner, manager, staff) and one for all sample customers.

For changing the code, `npm run dev` shows every change at once at http://localhost:5273.

## What customers can do

- Every pair is shown sharp and still, with lenses you can see through. It is modelled in real millimetres, and you can turn it yourself.
- Try them on: use our head, your own photo or your camera. You put a ring on each pupil and the pair gets its true size. The picture never leaves the browser.
- The eye test shows the rings that opticians use and sets their size with a bank card held against the screen. It is for fun, not a medical test.
- Prescription lenses can be ordered with the numbers from your optician.
- Buy as a guest or with an account, with extras for each item and a promo code, and pay at the door or by card. Card numbers are checked but never stored: only the brand and the last four digits are kept.
- Follow an order with its number and a phone number. With an account they can also cancel it until it is packed, save favourites, and change their details and password.
- Use the shop on a phone, with the keyboard only, or with less movement (the "reduced motion" setting of the device).

## What the team can do

The admin has its own look: a black dock at the bottom ("Lens room"). Each person gets one of three roles, and the server checks the role on every request:

| Page | Staff | Manager | Owner |
|---|---|---|---|
| Overview: sales and orders in a pair of glasses, sales by day, best sellers, how wide the faces are, reading strengths, what is left on the shelf, when people order, kinds, cities, lenses and extras | yes | yes | yes |
| Orders: filter, search, move on, cancel or take back, print a packing slip | yes | yes | yes |
| Stock: what is low, count and restock, every movement | yes | yes | yes |
| Products: words, prices, photos, colours and sizes | look only | yes | yes |
| Orders as a CSV file for Excel | | yes | yes |
| Customers, promo codes, and the log of who did what | | yes | yes |
| Team: add people, change roles, block, new passwords | | | yes |
| Settings: delivery price, free delivery from, the line at the top | | | yes |

The overview covers 7 days, 30 days, 90 days or a year, always compared with the time before. Every chart can also be read as a table.

## The database

`website/data/store.db` is one SQLite file with 15 tables, 3 views and 11 triggers. It is made from [`website/server/db/schema.sql`](website/server/db/schema.sql) the first time the shop starts. To look inside, open the file with [DB Browser for SQLite](https://sqlitebrowser.org).

| Tables | What they hold |
|---|---|
| `account`, `session` | Customers and the team in one table with a role, and who is signed in. Passwords are stored as salted scrypt hashes. |
| `category`, `product`, `product_image`, `variant`, `extra` | What is sold. A variant is one colour in one size, with its own code (LS001-01) and stock. |
| `orders`, `order_item`, `order_event` | What was bought at which price, and every step of the way to the door. |
| `stock_move` | Every change of the stock, with its reason. |
| `promo`, `saved`, `setting`, `admin_log` | Promo codes, favourites, settings, and what the team did. |

The important rules are kept by the database itself, so no part of the website can forget them:

- Nobody can buy more than there is: a trigger takes the stock with each order line, and an order that asks for too much is refused as a whole.
- Cancelling or taking back an order puts the stock back, once, and writes it down.
- The amounts of an order have to add up, and cannot be changed afterwards. Orders cannot be deleted.
- A finished order cannot be moved again, and there is always at least one active owner.

**Sample data:** 3 categories, 28 products, 60 colours, 196 colour and size combinations in stock, 8 extras (prescription, sun and screen lenses, cord, name in the case), 5 promo codes, 70 customers and 320 orders over the 120 days before the shop was first opened, and one login for each role.

## Folders

| Path | What is in it |
|---|---|
| `website/client/src/shop/` | The pages and the effect of this shop |
| `website/client/src/skin/` | The look of its admin |
| `website/client/src/admin/`, `common/`, `core/` | The admin pages, the bag, checkout and account, and the small tools they share |
| `website/client/public/` | Photos, 3D files and fonts |
| `website/server/` | The API (Express). What it promises is written in [`server/CONTRACT.md`](website/server/CONTRACT.md) |
| `website/server/seed/catalog.js` | The products, the promo codes and the sample team |
| `website/online/` | The free copy for GitHub Pages ([how it works](website/online/README.md)) |
| `website/shared/` | Rules for names, emails, phones and cards, used by the pages and by the server |
| `website/shop.config.js` | Name, order prefix and ports |
| `website/data/` | The database and uploaded photos (made on the first start) |
| `website/logins.json` | The sample logins (made on the first start). It is private and never goes to GitHub |

## Commands

Run these inside `website/`:

| Command | What it does |
|---|---|
| `npm start` | Builds the pages and starts the shop |
| `npm run dev` | Starts the shop for changing the code |
| `npm test` | 19 tests of the server: checkout, stock, roles, sign-in, reports |
| `npm run build:online` | Makes the free copy in `website/dist-online` |
| `npm run test:online` | The same tests on the free copy, and 3 more (needs Node.js 22.15) |
| `npm run reset-data` | Fresh sample data (asks first) |

`PORT` changes the port and `DATA_DIR` the place of the database. If you ever put the shop online, set `NODE_ENV=production`: the logins of the sample team are refused there until their passwords are changed.

## Credits

- **The glasses** were drawn and modelled for this shop, and the photos are renders of those models.
- **The head:** "Infinite, 3D Head Scan" by Lee Perry-Smith, based on a work at www.triplegangers.com, licence [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Changed for this shop: the file was made smaller, and the head was painted black on the front page and dark grey where it tries on a pair.
- **Typefaces:** Anybody by The Anybody Project Authors (Etcetera Type Co) and Outfit by The Outfit Project Authors, both SIL Open Font Licence 1.1 (the licences are in `website/client/public/fonts/`).
- The eye test uses the ring that the Swiss eye doctor Edmund Landolt published in 1888.
- **Tools:** Node.js with SQLite, Express, React, Vite and three.js.
