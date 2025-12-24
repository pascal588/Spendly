# 💰 SPENDLY - Personal Finance Tracker untuk Gen Z

> Modern, cepat, anti-ribet. Dark mode only.

---

## 🚀 CARA MENJALANKAN (3 Langkah)

### 1. Setup Database
```bash
cd apps/api
# Edit .env, isi DATABASE_URL dengan PostgreSQL connection string Anda
npx prisma migrate dev --name init
npm run seed  # Optional: isi data demo
```

### 2. Run Backend
```bash
cd apps/api
npm run dev
# → http://localhost:3000
```

### 3. Run Frontend
```bash
cd apps/web
npm run dev
# → http://localhost:5173
```

**Buka browser**: http://localhost:5173

---

## 📁 STRUKTUR FILE & PENJELASAN

### Backend (`apps/api/`)

**`prisma/schema.prisma`**
- Database schema: User, Transaction, Wishlist
- UUID untuk semua ID, relasi dengan foreign key

**`src/server.js`**
- API endpoints: POST/GET transactions, POST/GET wishlist
- Validasi input, kalkulasi summary (balance, status, weekly expense)

**`prisma/seed.js`**
- Data demo: 1 user, 6 transaksi, 3 wishlist

### Frontend (`apps/web/`)

**`src/components/QuickAddTransaction.jsx`**
- Form tambah transaksi: toggle type, input amount, pilih kategori
- Numeric keyboard di mobile, success feedback

**`src/components/VibeCheckDashboard.jsx`**
- Dashboard finansial: status (SAFE/WARNING/DANGER), balance, income/expense
- Weekly expense dengan progress bar, transaksi terbaru

**`src/components/WishlistTracker.jsx`**
- Tracking wishlist: progress bar, saved vs remaining
- Empty state, achievement badge saat 100%

**`src/App.jsx`**
- Main layout: header, responsive grid (3 kolom desktop, 1 kolom mobile)
- Sticky sidebar untuk QuickAdd

**`src/index.css`**
- Tailwind setup, dark mode (#0F0F0F background)
- Inter font, custom utilities

**`tailwind.config.js`**
- Design system: primary (#7C3AED purple), secondary (#84CC16 lime)

---

## 🎨 DESIGN SYSTEM

- **Background**: #0F0F0F (hitam)
- **Surface**: #181818 (card)
- **Primary**: #7C3AED (purple)
- **Secondary**: #84CC16 (lime green)
- **Font**: Inter
- **Style**: Neo-Brutalism, flat, bold, high-contrast

---

## 🔧 TROUBLESHOOTING

**Database error**: Pastikan PostgreSQL running, check DATABASE_URL di `.env`
**Port in use**: Kill process atau ganti port di server.js
**Tailwind tidak apply**: Restart Vite dev server

---

## 🎯 TECH STACK

Backend: Node.js 20 + Fastify + Prisma + PostgreSQL
Frontend: React + Vite + Tailwind CSS

---

**Built with ❤️ - Modern finance tracker anti-ribet untuk Gen Z**
