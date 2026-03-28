var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server/neon.ts
import { neonConfig } from "@neondatabase/serverless";
neonConfig.useWebSocket = false;
neonConfig.webSocketConstructor = void 0;
neonConfig.pipelineConnect = false;

// server/index.ts
import express3 from "express";

// server/routes.ts
import express from "express";
import { createServer } from "http";

// shared/schema.ts
var schema_exports = {};
__export(schema_exports, {
  drinkPrices: () => drinkPrices,
  insertDrinkPriceSchema: () => insertDrinkPriceSchema,
  insertOrderSchema: () => insertOrderSchema,
  insertSettingSchema: () => insertSettingSchema,
  orderStatusSchema: () => orderStatusSchema,
  orders: () => orders,
  settings: () => settings
});
import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
var orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  customerName: text("customer_name").notNull(),
  phoneNumber: text("phone_number"),
  // Optional phone number for newcomers
  items: text("items").array().notNull(),
  quantities: integer("quantities").array().notNull(),
  oatMilkItems: text("oat_milk_items").array().default([]),
  // Array of items with oat milk
  isNewcomer: boolean("is_newcomer").default(false),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow()
});
var drinkPrices = pgTable("drink_prices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  drinkName: text("drink_name").notNull().unique(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  category: varchar("category", { length: 10 }).notNull(),
  // 'hot' or 'cold'
  imageUrl: text("image_url")
  // Optional drink image
});
var settings = pgTable("settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(),
  value: text("value").notNull()
});
var insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true
});
var insertDrinkPriceSchema = createInsertSchema(drinkPrices).omit({
  id: true
});
var insertSettingSchema = createInsertSchema(settings).omit({
  id: true
});
var orderStatusSchema = z.enum(["pending", "preparing", "completed"]);

// server/db.ts
import { drizzle } from "drizzle-orm/neon-serverless";
import { Pool } from "@neondatabase/serverless";
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set. Please add the database integration.");
}
var connectionString = process.env.DATABASE_URL.includes("sslmode=require") ? process.env.DATABASE_URL : `${process.env.DATABASE_URL}${process.env.DATABASE_URL.includes("?") ? "&" : "?"}sslmode=require`;
var pool = new Pool({
  connectionString,
  max: 10,
  idleTimeoutMillis: 3e4,
  connectionTimeoutMillis: 2e3
});
var db = drizzle(pool, { schema: schema_exports });

// server/storage.ts
import { eq, sql as sql2 } from "drizzle-orm";
var DatabaseStorage = class {
  constructor() {
    this.initializeDefaultPrices();
  }
  async initializeDefaultPrices() {
    const defaultPrices = [
      { drinkName: "Latte", price: "7.00", category: "hot" },
      { drinkName: "Americano", price: "6.00", category: "hot" },
      { drinkName: "Matcha", price: "8.00", category: "hot" },
      { drinkName: "Chocolate", price: "8.00", category: "hot" },
      { drinkName: "Iced Latte", price: "8.00", category: "cold" },
      { drinkName: "Iced Americano", price: "7.00", category: "cold" },
      { drinkName: "Iced Matcha", price: "9.00", category: "cold" },
      { drinkName: "Iced Chocolate", price: "9.00", category: "cold" }
    ];
    for (const drink of defaultPrices) {
      const existing = await this.getDrinkPrice(drink.drinkName);
      if (!existing) {
        await db.insert(drinkPrices).values({
          drinkName: drink.drinkName,
          price: drink.price,
          category: drink.category
        });
      }
    }
    const defaultSettings = [
      { key: "oat_milk_price", value: "1.00" },
      { key: "barista_password", value: "cs123" },
      { key: "admin_password", value: "cs123" }
    ];
    for (const setting of defaultSettings) {
      const existing = await this.getSetting(setting.key);
      if (!existing) {
        await db.insert(settings).values(setting);
      }
    }
  }
  async getOrders() {
    return await db.select().from(orders).orderBy(sql2`${orders.createdAt} DESC`);
  }
  async getOrder(id) {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order;
  }
  async createOrder(insertOrder) {
    const [order] = await db.insert(orders).values(insertOrder).returning();
    return order;
  }
  async updateOrderStatus(id, status) {
    const [order] = await db.update(orders).set({ status }).where(eq(orders.id, id)).returning();
    return order;
  }
  async getDrinkPrices() {
    return await db.select().from(drinkPrices);
  }
  async getDrinkPrice(drinkName) {
    const [price] = await db.select().from(drinkPrices).where(eq(drinkPrices.drinkName, drinkName));
    return price;
  }
  async updateDrinkPrice(drinkName, price) {
    const [updated] = await db.insert(drinkPrices).values({ drinkName, price: price.toFixed(2), category: drinkName.toLowerCase().includes("iced") ? "cold" : "hot" }).onConflictDoUpdate({
      target: drinkPrices.drinkName,
      set: { price: price.toFixed(2) }
    }).returning();
    return updated;
  }
  async updateDrinkImage(drinkName, imageUrl) {
    const [updated] = await db.update(drinkPrices).set({ imageUrl }).where(eq(drinkPrices.drinkName, drinkName)).returning();
    return updated;
  }
  async getSetting(key) {
    const [setting] = await db.select().from(settings).where(eq(settings.key, key));
    return setting;
  }
  async setSetting(key, value) {
    const [setting] = await db.insert(settings).values({ key, value }).onConflictDoUpdate({
      target: settings.key,
      set: { value }
    }).returning();
    return setting;
  }
  async resetOrders() {
    await db.delete(orders);
  }
};
var storage = new DatabaseStorage();

// server/routes.ts
import { z as z2 } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";
import * as XLSX from "xlsx";
var uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
var upload = multer({
  dest: uploadDir,
  limits: { fileSize: 10 * 1024 * 1024 },
  // 10MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(null, false);
    }
  }
});
async function registerRoutes(app2) {
  app2.use("/uploads", express.static(uploadDir));
  app2.get("/api/orders", async (req, res) => {
    try {
      const orders2 = await storage.getOrders();
      const drinkPrices2 = await storage.getDrinkPrices();
      const priceMap = Object.fromEntries(drinkPrices2.map((dp) => [dp.drinkName, parseFloat(dp.price)]));
      const ordersWithItems = orders2.map((order) => ({
        ...order,
        items: order.items.map((item, index) => ({
          name: item,
          quantity: order.quantities[index],
          price: priceMap[item] || 0
        }))
      }));
      res.json(ordersWithItems);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });
  app2.post("/api/orders", async (req, res) => {
    try {
      const validatedData = insertOrderSchema.parse(req.body);
      const order = await storage.createOrder(validatedData);
      const sevenDaysAgo = /* @__PURE__ */ new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      res.status(201).json(order);
    } catch (error) {
      if (error instanceof z2.ZodError) {
        res.status(400).json({ message: "Invalid order data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create order" });
      }
    }
  });
  app2.patch("/api/orders/:id/status", async (req, res) => {
    try {
      const { id } = req.params;
      const parseResult = orderStatusSchema.safeParse(req.body.status);
      if (!parseResult.success) {
        return res.status(400).json({ message: "Invalid status", errors: parseResult.error.errors });
      }
      const updatedOrder = await storage.updateOrderStatus(id, parseResult.data);
      if (!updatedOrder) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.json(updatedOrder);
    } catch (error) {
      res.status(500).json({ message: "Failed to update order status" });
    }
  });
  app2.get("/api/drink-prices", async (req, res) => {
    try {
      const prices = await storage.getDrinkPrices();
      res.json(prices);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch drink prices" });
    }
  });
  app2.put("/api/drink-prices/:drinkName", async (req, res) => {
    try {
      const { drinkName } = req.params;
      const { price } = z2.object({ price: z2.number().positive() }).parse(req.body);
      const updatedPrice = await storage.updateDrinkPrice(drinkName, price);
      res.json(updatedPrice);
    } catch (error) {
      if (error instanceof z2.ZodError) {
        res.status(400).json({ message: "Invalid price", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update drink price" });
      }
    }
  });
  app2.put("/api/drink-prices/:drinkName/image", async (req, res) => {
    try {
      const { drinkName } = req.params;
      const { imageUrl } = z2.object({ imageUrl: z2.string().nullable() }).parse(req.body);
      const updatedDrink = await storage.updateDrinkImage(drinkName, imageUrl);
      res.json(updatedDrink);
    } catch (error) {
      if (error instanceof z2.ZodError) {
        res.status(400).json({ message: "Invalid image URL", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update drink image" });
      }
    }
  });
  app2.post("/api/upload-drink-image", upload.single("image"), async (req, res) => {
    try {
      if (!req.file || !req.body.drinkName) {
        return res.status(400).json({ message: "Image file and drink name are required" });
      }
      const imageUrl = `/uploads/${req.file.filename}`;
      res.json({ imageUrl });
    } catch (error) {
      res.status(500).json({ message: "Failed to upload image" });
    }
  });
  app2.get("/api/settings/:key", async (req, res) => {
    try {
      const { key } = req.params;
      const setting = await storage.getSetting(key);
      if (!setting) {
        return res.status(404).json({ message: "Setting not found" });
      }
      res.json(setting);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch setting" });
    }
  });
  app2.put("/api/settings/:key", async (req, res) => {
    try {
      const { key } = req.params;
      const { value } = z2.object({ value: z2.string() }).parse(req.body);
      const setting = await storage.setSetting(key, value);
      res.json(setting);
    } catch (error) {
      if (error instanceof z2.ZodError) {
        res.status(400).json({ message: "Invalid setting value", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update setting" });
      }
    }
  });
  app2.post("/api/upload-qr", upload.single("qrImage"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }
      const filePath = `/uploads/${req.file.filename}`;
      await storage.setSetting("payment_qr_image", filePath);
      res.json({ message: "QR code uploaded successfully", path: filePath });
    } catch (error) {
      res.status(500).json({ message: "Failed to upload QR code" });
    }
  });
  app2.use("/uploads", express.static(uploadDir));
  app2.get("/api/stats", async (req, res) => {
    try {
      const orders2 = await storage.getOrders();
      const today = /* @__PURE__ */ new Date();
      today.setHours(0, 0, 0, 0);
      const todayOrders = orders2.filter((order) => {
        const orderDate = order.createdAt ? new Date(order.createdAt) : /* @__PURE__ */ new Date();
        return orderDate >= today;
      });
      const stats = {
        pending: orders2.filter((o) => o.status === "pending").length,
        preparing: orders2.filter((o) => o.status === "preparing").length,
        completed: todayOrders.filter((o) => o.status === "completed").length,
        newcomers: orders2.filter((o) => o.isNewcomer && o.status !== "completed").length
      };
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch statistics" });
    }
  });
  app2.get("/api/export/completed-orders", async (req, res) => {
    try {
      const orders2 = await storage.getOrders();
      const drinkPrices2 = await storage.getDrinkPrices();
      const priceMap = Object.fromEntries(drinkPrices2.map((dp) => [dp.drinkName, parseFloat(dp.price)]));
      const completedOrders = [];
      const oatMilkPrice = await storage.getSetting("oat_milk_price").then((s) => s ? parseFloat(s.value) : 1);
      for (const order of orders2.filter((o) => o.status === "completed")) {
        const orderDate = order.createdAt ? new Date(order.createdAt) : /* @__PURE__ */ new Date();
        const malaysiaTime = new Date(orderDate.getTime() + 8 * 60 * 60 * 1e3);
        const dateStr = malaysiaTime.toISOString().split("T")[0];
        const timeStr = malaysiaTime.toISOString().split("T")[1].split(".")[0];
        for (let i = 0; i < order.items.length; i++) {
          const itemName = order.items[i];
          const quantity = order.quantities[i];
          const basePrice = priceMap[itemName] || 0;
          const hasOatMilk = order.oatMilkItems?.includes(itemName) || false;
          const unitPrice = basePrice + (hasOatMilk ? oatMilkPrice : 0);
          for (let j = 0; j < quantity; j++) {
            completedOrders.push({
              "Order ID": order.id.slice(-5),
              "Customer Name": order.customerName,
              "Phone Number": order.phoneNumber || "N/A",
              "Drink Name": itemName,
              "Oat Milk": hasOatMilk ? "Yes" : "No",
              "Unit Price (RM)": unitPrice,
              "Is Newcomer": order.isNewcomer ? "Yes" : "No",
              "Order Date (MYT)": dateStr,
              "Order Time (MYT)": timeStr
            });
          }
        }
      }
      if (completedOrders.length === 0) {
        return res.status(404).json({ message: "No completed orders found" });
      }
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(completedOrders);
      const colWidths = [
        { wch: 10 },
        // Order ID
        { wch: 20 },
        // Customer Name
        { wch: 15 },
        // Phone Number
        { wch: 25 },
        // Drink Name
        { wch: 10 },
        // Oat Milk
        { wch: 15 },
        // Unit Price
        { wch: 12 },
        // Is Newcomer
        { wch: 15 },
        // Order Date
        { wch: 15 }
        // Order Time
      ];
      ws["!cols"] = colWidths;
      XLSX.utils.book_append_sheet(wb, ws, "Completed Orders");
      const excelBuffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
      const filename = `completed-orders-${(/* @__PURE__ */ new Date()).toISOString().split("T")[0]}.xlsx`;
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.send(excelBuffer);
    } catch (error) {
      console.error("Export error:", error);
      res.status(500).json({ message: "Failed to export completed orders" });
    }
  });
  app2.post("/api/verify-password", async (req, res) => {
    try {
      const { type, password } = z2.object({
        type: z2.enum(["barista", "admin"]),
        password: z2.string()
      }).parse(req.body);
      const key = `${type}_password`;
      const setting = await storage.getSetting(key);
      const correctPassword = setting?.value || "cs123";
      if (password === correctPassword) {
        res.json({ success: true });
      } else {
        res.status(401).json({ success: false, message: "Incorrect password" });
      }
    } catch (error) {
      if (error instanceof z2.ZodError) {
        res.status(400).json({ message: "Invalid request", errors: error.errors });
      } else {
        res.status(500).json({ message: "Verification failed" });
      }
    }
  });
  app2.post("/api/orders/reset", async (req, res) => {
    try {
      await storage.resetOrders();
      res.json({ message: "All orders have been reset" });
    } catch (error) {
      res.status(500).json({ message: "Failed to reset orders" });
    }
  });
  const httpServer = createServer(app2);
  return httpServer;
}

// server/vite.ts
import express2 from "express";
import fs2 from "fs";
import path3 from "path";
import { createServer as createViteServer, createLogger } from "vite";

// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path2 from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
var vite_config_default = defineConfig({
  plugins: [
    react(),
    runtimeErrorOverlay(),
    ...process.env.NODE_ENV !== "production" && process.env.REPL_ID !== void 0 ? [
      await import("@replit/vite-plugin-cartographer").then(
        (m) => m.cartographer()
      )
    ] : []
  ],
  resolve: {
    alias: {
      "@": path2.resolve(import.meta.dirname, "client", "src"),
      "@shared": path2.resolve(import.meta.dirname, "shared"),
      "@assets": path2.resolve(import.meta.dirname, "attached_assets")
    }
  },
  root: path2.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path2.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true
  },
  server: {
    fs: {
      strict: true,
      deny: ["**/.*"]
    }
  }
});

// server/vite.ts
import { nanoid } from "nanoid";
var viteLogger = createLogger();
function log(message, source = "express") {
  const formattedTime = (/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}
async function setupVite(app2, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      }
    },
    server: serverOptions,
    appType: "custom"
  });
  app2.use(vite.middlewares);
  app2.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path3.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html"
      );
      let template = await fs2.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app2) {
  const distPath = path3.resolve(import.meta.dirname, "public");
  if (!fs2.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app2.use(express2.static(distPath));
  app2.use("*", (_req, res) => {
    res.sendFile(path3.resolve(distPath, "index.html"));
  });
}

// server/index.ts
var app = express3();
app.use(express3.json());
app.use(express3.urlencoded({ extended: false }));
app.use((req, res, next) => {
  const start = Date.now();
  const path4 = req.path;
  let capturedJsonResponse = void 0;
  const originalResJson = res.json;
  res.json = function(bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path4.startsWith("/api")) {
      let logLine = `${req.method} ${path4} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    }
  });
  next();
});
(async () => {
  const server = await registerRoutes(app);
  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  const port = parseInt(process.env.PORT || "5000", 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true
  }, () => {
    log(`serving on port ${port}`);
  });
})();
