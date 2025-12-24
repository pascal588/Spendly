import Fastify from "fastify";
import cors from "@fastify/cors";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";

dotenv.config();

const app = Fastify({ logger: true });
const prisma = new PrismaClient();

await app.register(cors, { origin: true });

// Health check
app.get("/", async () => {
  return { status: "API Spendly running" };
});

// POST /transactions - Add new transaction
app.post("/transactions", async (request, reply) => {
  try {
    const { userId, amount, category, type, description } = request.body;

    // Input validation
    if (!userId || !amount || !category || !type) {
      return reply.status(400).send({
        error: "Missing required fields: userId, amount, category, type"
      });
    }

    if (typeof amount !== "number" || amount <= 0) {
      return reply.status(400).send({
        error: "Amount must be a positive number"
      });
    }

    if (!["income", "expense"].includes(type)) {
      return reply.status(400).send({
        error: "Type must be either 'income' or 'expense'"
      });
    }

    const transaction = await prisma.transaction.create({
      data: {
        userId,
        amount,
        category,
        type,
        description: description || null
      }
    });

    return reply.status(201).send(transaction);
  } catch (error) {
    app.log.error(error);
    return reply.status(500).send({ error: "Failed to create transaction" });
  }
});

// GET /transactions/summary - Get financial summary
app.get("/transactions/summary", async (request, reply) => {
  try {
    const { userId } = request.query;

    if (!userId) {
      return reply.status(400).send({ error: "userId query parameter required" });
    }

    // Get all transactions for user
    const transactions = await prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" }
    });

    // Calculate totals
    const totalIncome = transactions
      .filter(t => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpense = transactions
      .filter(t => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);

    const balance = totalIncome - totalExpense;

    // Get weekly expenses (last 7 days)
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const weeklyExpenses = await prisma.transaction.findMany({
      where: {
        userId,
        type: "expense",
        createdAt: { gte: weekAgo }
      }
    });

    const weeklyTotal = weeklyExpenses.reduce((sum, t) => sum + t.amount, 0);

    // Determine status
    let status = "SAFE";
    if (balance < 0) {
      status = "DANGER";
    } else if (balance < totalExpense * 0.2) {
      status = "WARNING";
    }

    return reply.send({
      balance,
      totalIncome,
      totalExpense,
      weeklyExpense: weeklyTotal,
      status,
      recentTransactions: transactions.slice(0, 10)
    });
  } catch (error) {
    app.log.error(error);
    return reply.status(500).send({ error: "Failed to get summary" });
  }
});

// POST /wishlist - Add new wishlist item
app.post("/wishlist", async (request, reply) => {
  try {
    const { userId, itemName, targetPrice, savedAmount } = request.body;

    // Input validation
    if (!userId || !itemName || !targetPrice) {
      return reply.status(400).send({
        error: "Missing required fields: userId, itemName, targetPrice"
      });
    }

    if (typeof targetPrice !== "number" || targetPrice <= 0) {
      return reply.status(400).send({
        error: "Target price must be a positive number"
      });
    }

    const wishlist = await prisma.wishlist.create({
      data: {
        userId,
        itemName,
        targetPrice,
        savedAmount: savedAmount || 0
      }
    });

    return reply.status(201).send(wishlist);
  } catch (error) {
    app.log.error(error);
    return reply.status(500).send({ error: "Failed to create wishlist item" });
  }
});

// GET /wishlist - Get all wishlist items
app.get("/wishlist", async (request, reply) => {
  try {
    const { userId } = request.query;

    if (!userId) {
      return reply.status(400).send({ error: "userId query parameter required" });
    }

    const wishlists = await prisma.wishlist.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" }
    });

    // Add progress percentage to each item
    const wishlistsWithProgress = wishlists.map(item => ({
      ...item,
      progress: Math.min((item.savedAmount / item.targetPrice) * 100, 100),
      remaining: Math.max(item.targetPrice - item.savedAmount, 0)
    }));

    return reply.send(wishlistsWithProgress);
  } catch (error) {
    app.log.error(error);
    return reply.status(500).send({ error: "Failed to get wishlist" });
  }
});

// Graceful shutdown
const closeGracefully = async (signal) => {
  app.log.info(`Received signal ${signal}, closing gracefully`);
  await prisma.$disconnect();
  await app.close();
  process.exit(0);
};

process.on("SIGINT", closeGracefully);
process.on("SIGTERM", closeGracefully);

app.listen({ port: 3000, host: "0.0.0.0" });

