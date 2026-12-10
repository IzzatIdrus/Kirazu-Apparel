# Kirazu Apparel — Storefront & Store Manager

**IMS566 Advanced Web Design, Development and Content Management — Individual Assignment**

A responsive e-commerce web application prototype for **Kirazu Apparel**, the Kota Kinabalu
streetwear label by **Daniesh Suffian** (“A bond that cannot be cut.”). The project pairs a
customer-facing storefront with a password-protected store-manager area: a sales dashboard,
an order list and an inventory screen.

- **Live site (GitHub Pages):** `https://<IzzatIdrus>.github.io/<Kirazu-Apparel>/`
- **Repository:** `https://github.com/<IzzatIdrus>/<Kirazu-Apparel>`

> Replace the two links above with your own before submitting.

---

## 1. Project description

Kirazu Apparel sells heavyweight, hand-printed Japanese-aesthetics streetwear in small runs.
The site lets a shopper browse Drop 01, filter by category, pick a size, add pieces to a bag and
complete a simulated checkout. Orders placed on the storefront are written to the same order
dataset that feeds the manager dashboard, so the numbers on the charts react immediately.

There is **no backend** — this is a front-end prototype. "Authentication" is simulated with
hard-coded demo accounts plus accounts registered in the browser, and all data persists in
`localStorage`.

---

## 2. Features

### Authentication (simulated)
- Combined **Sign in / Create account** screen with clear, but only for admin, and inline error feedback.
- Field-level and form-level validation (empty fields, email format, password length, matching
  passwords, terms acceptance, duplicate email).
- Demo accounts listed on the login page; click a row to fill the form.
- Protected pages (`dashboard.html`, `orders.html`, `inventory.html`) redirect guests to the login
  page and return them to the requested page afterwards (`?next=`).
- Session is shown in the navigation (avatar + name) with a sign-out menu.

### Navigation
- One shared, responsive Bootstrap navbar injected on every page (identical order and styling).
- Active-page indicator, mobile hamburger menu, live cart badge.
- Manager links appear only when signed in.
- Consistent four-column footer with contact, social and store links.

### Dashboard
- Greeting with the signed-in user, role and date.
- Four KPI cards: paid revenue, order count, average order value, units in stock.
- **Chart.js revenue-by-month bar chart** (last six months, interactive tooltips).
- **Chart.js revenue-by-category doughnut** with a percentage legend.
- Recent orders table and a "needs attention" low-stock list.
- All figures are calculated from the order data, not hard-coded.

### Data view pages (two)
1. **Orders** (`orders.html`) — searchable, filterable (status) and sortable order table with a
   detail modal and live status updates.
2. **Inventory** (`inventory.html`) — SKU table with stock bars, status badges, search/category/
   stock filters and restock controls.

### Storefront
- Home page: campaign hero, scrolling marquee, brand promises, featured products, brand story,
  pull quote and newsletter sign-up.
- Shop page: category chips, keyword search, sorting and empty state.
- Cart & checkout: quantity steppers, live totals, free-shipping progress, validated delivery
  form (Malaysian states/postcode), simulated payment and an order receipt.

### Technical
- Responsive layout from 360px to wide desktop using the Bootstrap 5 grid plus CSS Grid.
- Semantic HTML landmarks, `alt` text, ARIA labels, visible focus states and a
  `prefers-reduced-motion` fallback.
- Page metadata on every page (title, description, author, Open Graph) plus Organisation
  structured data (`JSON-LD`) on the home page.
- Code split by concern: data layer, layout/components, then one script per page, all commented.

---

## 3. How to test the login

1. Open the site and click **Sign in** (top right), or go straight to `login.html`.
2. Use one of the demo accounts — or click the row to fill it automatically:

   | Role | Email | Password |
   |---|---|---|
   | Owner (Daniesh) | `admin@kirazu.com` | `kirazu123` |
   | Store manager (Amira) | `staff@kirazu.com` | `staff123` |

3. **Error handling to demonstrate:**
   - Submit the form empty → “Please enter your email address and password.”
   - Enter a wrong password → “Incorrect email or password. Please try again.” (fields turn red).
   - On **Create account**, use mismatched passwords, a short password, or an existing email to
     see the specific messages.
4. After signing in you are taken to the dashboard. Try opening `orders.html` in a new tab while
   signed out to see the redirect to `login.html?next=orders.html`.
5. Sign out from the avatar menu.

> New accounts are saved in the browser's `localStorage` only. Clearing site data resets them,
> along with any orders you place.

---

## 4. Frameworks & libraries

| Purpose | Tool |
|---|---|
| Front-end framework / grid | **Bootstrap 5.3.3** (CDN) |
| Charts | **Chart.js 4.4.1** (CDN) |
| Type | **Bebas Neue**, **Shippori Mincho**, **Inter** via Google Fonts |
| Icons | Inline SVG (no icon-font dependency) |
| Data & state | Vanilla JavaScript + `localStorage` |
| Styling | Custom `assets/css/style.css` layered over Bootstrap |

No build step, bundler or package manager is required.

---

## 5. File structure

```
├── index.html            Home / campaign page
├── shop.html             Product catalogue with filters
├── cart.html             Bag, checkout form and receipt
├── login.html            Sign in / create account
├── dashboard.html        Sales dashboard with charts
├── orders.html           Data view 1 — order list
├── inventory.html        Data view 2 — stock control
├── about.html            Brand story, process and contact
├── README.md
└── assets/
    ├── css/style.css     Theme, components, responsive rules
    └── js/
        ├── data.js       Products, orders, cart, auth, formatting
        ├── layout.js     Shared navbar, footer, toasts, add-to-bag
        ├── home.js       Featured grid + newsletter
        ├── shop.js       Filtering, search, sorting
        ├── cart.js       Bag + checkout validation
        ├── auth.js       Sign in / register logic
        ├── dashboard.js  KPIs and Chart.js charts
        ├── orders.js     Order table, modal, status updates
        └── inventory.js  Stock table and restocking
```

---

## 6. Publish on GitHub Pages

1. Create a new repository and push this folder to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Kirazu Apparel storefront and store manager"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```
2. In the repository: **Settings → Pages → Build and deployment**.
3. Set **Source: Deploy from a branch**, **Branch: `main`**, **Folder: `/ (root)`**, then **Save**.
4. Wait for the deployment, then open `https://<your-username>.github.io/<repo-name>/`.

All links are relative, so the site works from a project sub-path without changes.
It can also be opened directly from disk, though a local server is recommended:
```bash
python3 -m http.server 8000
```

---

## 7. Notes & limitations

- Data is per-browser (`localStorage`): orders, stock changes, registered accounts and the session
  do not sync between devices. This is intentional for a front-end-only prototype.
- Checkout simulates payment; no card data is collected or sent anywhere.
- Product photography and campaign imagery were generated for this academic project; prices,
  stock levels and the seeded order history are sample data. The brand name, tagline and social
  links belong to Kirazu Apparel.
- Authentication is deliberately simple and is **not** suitable for production — passwords are
  stored in plain text in `localStorage` for demonstration only.
