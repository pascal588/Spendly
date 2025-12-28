import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { pipeline } from "stream/promises";
import ExcelJS from "exceljs";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Inisialisasi folder upload jika belum ada
// (Initialize upload folder if not exists)
const uploadDir = path.join(__dirname, "../uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const app = Fastify({ logger: true });
const prisma = new PrismaClient();

// Registrasi Plugin
await app.register(cors, { origin: true });
await app.register(jwt, { secret: process.env.JWT_SECRET || "dev-secret" });
await app.register(multipart);
await app.register(fastifyStatic, { root: uploadDir, prefix: "/uploads/" });

// Middleware Otentikasi
// (Authentication Middleware)
app.decorate("authenticate", async function (request, reply) {
  try {
    await request.jwtVerify();
  } catch (err) {
    reply.status(401).send({ error: "Unauthorized" });
  }
});

// Helper: Update Streak Pengguna
async function updateUserStreak(userId) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let streak = await prisma.userStreak.findUnique({ where: { userId } });

  if (!streak) {
    await prisma.userStreak.create({ data: { userId, currentStreak: 1, longestStreak: 1 } });
    return;
  }

  const last = new Date(streak.lastActivityAt); last.setHours(0, 0, 0, 0);
  const diff = Math.floor((today - last) / (86400000));

  if (diff === 1) {
    // Lanjut streak
    await prisma.userStreak.update({
      where: { userId },
      data: {
        currentStreak: streak.currentStreak + 1,
        longestStreak: Math.max(streak.currentStreak + 1, streak.longestStreak),
        lastActivityAt: new Date()
      }
    });
  } else if (diff > 1) {
    // Reset streak
    await prisma.userStreak.update({ where: { userId }, data: { currentStreak: 1, lastActivityAt: new Date() } });
  } else {
    // Hari yang sama, update timestamp saja
    await prisma.userStreak.update({ where: { userId }, data: { lastActivityAt: new Date() } });
  }
}

// Helper: Cek Pencapaian (Achievements)
async function checkAchievements(userId) {
  const count = await prisma.transaction.count({ where: { userId } });
  const achs = [
    { type: "first_tx", title: "Langkah Awal", desc: "Transaksi pertama kamu! 🌱", count: 1, icon: "🌱" },
    { type: "casual", title: "Mulai Rutin", desc: "Sudah mencatat 10 transaksi 📝", count: 10, icon: "📝" },
    { type: "pro", title: "Ahli Anggaran", desc: "Mencapai 50 transaksi 🚀", count: 50, icon: "�" }
  ];

  for (const a of achs) {
    if (count >= a.count) {
      const exist = await prisma.achievement.findFirst({ where: { userId, type: a.type } });
      if (!exist) {
        await prisma.achievement.create({
          data: { userId, type: a.type, title: a.title, description: a.desc, icon: a.icon }
        });
      }
    }
  }
}

// --- ROUTES ---

// AUTH (Otentikasi)
app.post("/auth/register", async (req, reply) => {
  const { email, password, name } = req.body;
  if (await prisma.user.findUnique({ where: { email } })) return reply.status(400).send({ error: "Email sudah terdaftar" });

  const user = await prisma.user.create({
    data: { email, passwordHash: await bcrypt.hash(password, 10), name }
  });

  await prisma.userStreak.create({ data: { userId: user.id } });

  const token = app.jwt.sign({ userId: user.id, email });
  return reply.status(201).send({ token, user });
});

app.post("/auth/login", async (req, reply) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return reply.status(401).send({ error: "Email atau password salah" });
  }

  const token = app.jwt.sign({ userId: user.id, email });
  return reply.send({ token, user });
});

app.get("/auth/me", { onRequest: [app.authenticate] }, async (req, reply) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
  return reply.send(user || {});
});

// UPLOAD
app.post("/upload", { onRequest: [app.authenticate] }, async (req, reply) => {
  const data = await req.file();
  if (!data) return reply.status(400).send({ error: "File tidak ditemukan" });

  const filename = `${Date.now()}-${data.filename.replace(/\s+/g, '-')}`;
  await pipeline(data.file, fs.createWriteStream(path.join(uploadDir, filename)));

  return reply.send({ url: `/uploads/${filename}` });
});

// TRANSACTIONS (Transaksi)
app.post("/transactions", { onRequest: [app.authenticate] }, async (req, reply) => {
  const { amount, category, type, description, attachment, date } = req.body;
  const userId = req.user.userId;
  const parsedAmount = parseFloat(amount);

  if (isNaN(parsedAmount)) {
    return reply.status(400).send({ error: "Jumlah tidak valid" });
  }

  const tx = await prisma.transaction.create({
    data: {
      userId,
      amount: parsedAmount,
      category,
      type,
      description,
      attachment,
      createdAt: date ? new Date(date) : undefined
    }
  });
  await updateUserStreak(userId);
  await checkAchievements(userId);
  return reply.status(201).send(tx);
});

app.get("/transactions/summary", { onRequest: [app.authenticate] }, async (req, reply) => {
  const userId = req.user.userId;
  const txs = await prisma.transaction.findMany({ where: { userId }, orderBy: { createdAt: "desc" } });

  const inc = txs.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const exp = txs.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const bal = inc - exp;
  let status = bal < 0 ? "DANGER" : bal < exp * 0.2 ? "WARNING" : "SAFE";

  return reply.send({ balance: bal, totalIncome: inc, totalExpense: exp, status, recentTransactions: txs.slice(0, 10) });
});

app.get("/transactions/filter", { onRequest: [app.authenticate] }, async (req, reply) => {
  const { startDate, endDate, type, search } = req.query;
  const where = { userId: req.user.userId };

  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = new Date(startDate);
    if (endDate) where.createdAt.lte = new Date(endDate);
  }

  if (type && type !== 'all') where.type = type;
  if (search) {
    where.OR = [
      { category: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } }
    ];
  }

  const txs = await prisma.transaction.findMany({ where, orderBy: { createdAt: 'desc' } });
  return reply.send(txs);
});

app.get("/transactions/month/:monthYear", { onRequest: [app.authenticate] }, async (req, reply) => {
  const [y, m] = req.params.monthYear.split('-');
  const txs = await prisma.transaction.findMany({
    where: {
      userId: req.user.userId,
      createdAt: {
        gte: new Date(y, m - 1, 1),
        lte: new Date(y, m, 0, 23, 59, 59)
      }
    }
  });
  return reply.send({ transactions: txs });
});

app.delete("/transactions/:id", { onRequest: [app.authenticate] }, async (req, reply) => {
  const tx = await prisma.transaction.findUnique({ where: { id: req.params.id } });
  if (tx?.userId !== req.user.userId) return reply.status(404).send({ error: "Tidak ditemukan" });

  await prisma.transaction.delete({ where: { id: req.params.id } });
  return reply.send({ success: true });
});

// ASSETS (Aset)
app.get("/assets", { onRequest: [app.authenticate] }, async (req, reply) => {
  return reply.send(await prisma.asset.findMany({ where: { userId: req.user.userId } }));
});

app.post("/assets", { onRequest: [app.authenticate] }, async (req, reply) => {
  const { name, type, value, notes } = req.body;
  const asset = await prisma.asset.create({
    data: { userId: req.user.userId, name, type, value: parseFloat(value), notes }
  });
  return reply.send(asset);
});

app.delete("/assets/:id", { onRequest: [app.authenticate] }, async (req, reply) => {
  const a = await prisma.asset.findUnique({ where: { id: req.params.id } });
  if (a?.userId !== req.user.userId) return reply.status(404).send({ error: "Tidak ditemukan" });

  await prisma.asset.delete({ where: { id: req.params.id } });
  return reply.send({ success: true });
});

// CATEGORIES (Kategori)
app.get("/categories", { onRequest: [app.authenticate] }, async (req, reply) => {
  return reply.send(await prisma.category.findMany({ where: { userId: req.user.userId } }));
});

app.post("/categories", { onRequest: [app.authenticate] }, async (req, reply) => {
  const { name, type, icon, color } = req.body;
  try {
    const c = await prisma.category.create({
      data: { userId: req.user.userId, name, type, icon, color }
    });
    return reply.send(c);
  } catch { return reply.status(400).send({ error: "Kategori sudah ada" }); }
});

app.delete("/categories/:id", { onRequest: [app.authenticate] }, async (req, reply) => {
  const c = await prisma.category.findUnique({ where: { id: req.params.id } });
  if (c?.userId !== req.user.userId) return reply.status(404).send({ error: "Tidak ditemukan" });

  await prisma.category.delete({ where: { id: req.params.id } });
  return reply.send({ success: true });
});

// EXPORT: Styled Excel
app.get("/export/excel", { onRequest: [app.authenticate] }, async (req, reply) => {
  const userId = req.user.userId;
  const txs = await prisma.transaction.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });

  const wb = new ExcelJS.Workbook();
  const txSheet = wb.addWorksheet('Transaksi');

  // Define Columns
  txSheet.columns = [
    { header: 'Tanggal', key: 'date', width: 20 },
    { header: 'Tipe', key: 'type', width: 15 },
    { header: 'Kategori', key: 'category', width: 20 },
    { header: 'Jumlah (Rp)', key: 'amount', width: 20 },
    { header: 'Deskripsi', key: 'description', width: 30 }
  ];

  // Style Header
  txSheet.getRow(1).font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } };
  txSheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F46E5' } }; // Primary color
  txSheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };

  // Add Data
  txs.forEach(t => {
    const row = txSheet.addRow({
      date: t.createdAt,
      type: t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
      category: t.category,
      amount: t.amount,
      description: t.description || '-'
    });

    // Style Amount
    const amountCell = row.getCell('amount');
    amountCell.numFmt = '"Rp" #,##0';
    amountCell.font = { color: { argb: t.type === 'income' ? 'FF10B981' : 'FFEF4444' } }; // Green or Red
  });

  reply.header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  reply.header('Content-Disposition', 'attachment; filename="Laporan_Keuangan_Spendly.xlsx"');
  return reply.send(await wb.xlsx.writeBuffer());
});

// STATS: Comparison (12 Months)
app.get("/stats/comparison", { onRequest: [app.authenticate] }, async (req, reply) => {
  const userId = req.user.userId;
  const today = new Date();
  const results = [];

  for (let i = 11; i >= 0; i--) {
    const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const y = date.getFullYear();
    const m = date.getMonth();
    const monthName = date.toLocaleString('id-ID', { month: 'short' });

    const startDate = new Date(y, m, 1);
    const endDate = new Date(y, m + 1, 0, 23, 59, 59);

    const txs = await prisma.transaction.findMany({
      where: {
        userId,
        createdAt: { gte: startDate, lte: endDate }
      }
    });

    const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

    results.push({
      month: `${monthName} ${y}`,
      income,
      expense
    });
  }

  return reply.send(results);
});

// BUDGETS & OTHERS
app.get("/budgets/progress/:monthYear", { onRequest: [app.authenticate] }, async (req, reply) => {
  const { monthYear } = req.params;
  const bs = await prisma.budget.findMany({ where: { userId: req.user.userId, monthYear } });

  const userId = req.user.userId;
  const [y, m] = monthYear.split('-');
  const txs = await prisma.transaction.findMany({
    where: {
      userId,
      type: 'expense',
      createdAt: {
        gte: new Date(y, m - 1, 1),
        lte: new Date(y, m, 0, 23, 59, 59)
      }
    }
  });

  const prog = bs.map(b => {
    const spent = txs.filter(t => t.category === b.category).reduce((s, t) => s + t.amount, 0);
    return {
      ...b,
      spent,
      remaining: b.amount - spent,
      percentage: (spent / b.amount) * 100,
      status: spent > b.amount ? 'exceeded' : spent > 0.8 * b.amount ? 'warning' : 'safe'
    };
  });
  return reply.send(prog);
});

// ADDED: Endpoint for listing budgets (was missing/404)
app.get("/budgets/:monthYear", { onRequest: [app.authenticate] }, async (req, reply) => {
  const { monthYear } = req.params;
  const bs = await prisma.budget.findMany({ where: { userId: req.user.userId, monthYear } });
  return reply.send(bs);
});


app.post("/budgets", { onRequest: [app.authenticate] }, async (req, reply) => {
  const { category, amount, monthYear } = req.body;
  const b = await prisma.budget.upsert({
    where: { userId_category_monthYear: { userId: req.user.userId, category, monthYear } },
    create: { userId: req.user.userId, category, amount: parseFloat(amount), monthYear },
    update: { amount: parseFloat(amount) }
  });
  return reply.send(b);
});

app.get("/wishlists", { onRequest: [app.authenticate] }, async (req, reply) => {
  const ws = await prisma.wishlist.findMany({ where: { userId: req.user.userId } });
  return reply.send(ws.map(w => ({
    ...w,
    progress: (w.savedAmount / w.targetPrice) * 100,
    remaining: w.targetPrice - w.savedAmount
  })));
});

app.post("/wishlists", { onRequest: [app.authenticate] }, async (req, reply) => {
  const { itemName, targetPrice } = req.body;
  return reply.send(await prisma.wishlist.create({
    data: { userId: req.user.userId, itemName, targetPrice: parseFloat(targetPrice) }
  }));
});

app.get("/streak", { onRequest: [app.authenticate] }, async (req, reply) => {
  const s = await prisma.userStreak.findUnique({ where: { userId: req.user.userId } });
  return reply.send(s || { currentStreak: 0 });
});

app.get("/achievements", { onRequest: [app.authenticate] }, async (req, reply) => {
  const types = ["first_tx", "casual", "pro"];
  const userAch = await prisma.achievement.findMany({ where: { userId: req.user.userId } });
  return reply.send(types.map(t => {
    const f = userAch.find(a => a.type === t);
    return f ? { ...f, unlocked: true } : { type: t, title: t, unlocked: false, icon: "🔒" };
  }));
});

app.get("/ai/insights", { onRequest: [app.authenticate] }, async (req, reply) => {
  return reply.send({ insights: [{ content: "Terus pantau pengeluaranmu!", type: "info" }] });
});

app.post("/ai/chat", { onRequest: [app.authenticate] }, async (req, reply) => {
  return reply.send({ message: "Halo! Saya adalah asisten keuanganmu." });
});

const start = async () => {
  try {
    await app.listen({ port: 3000, host: '0.0.0.0' });
    console.log('Server berjalan di port 3000');
  } catch (err) { app.log.error(err); process.exit(1); }
};
start();
