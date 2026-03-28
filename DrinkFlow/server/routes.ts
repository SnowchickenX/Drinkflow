import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertOrderSchema, orderStatusSchema } from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";
import * as XLSX from "xlsx";

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(null, false);
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Serve static files from uploads directory
  app.use('/uploads', express.static(uploadDir));
  // Get all orders
  app.get("/api/orders", async (req, res) => {
    try {
      const orders = await storage.getOrders();
      const drinkPrices = await storage.getDrinkPrices();
      const priceMap = Object.fromEntries(drinkPrices.map(dp => [dp.drinkName, parseFloat(dp.price)]));
      
      const ordersWithItems = orders.map(order => ({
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

  // Create new order
  app.post("/api/orders", async (req, res) => {
    try {
      const validatedData = insertOrderSchema.parse(req.body);
      const order = await storage.createOrder(validatedData);

      // Clean up orders older than 7 days
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      
      try {
        await storage.deleteOrdersOlderThan(sevenDaysAgo);
      } catch (err) {
        console.error("Cleanup error:", err);
      }

      res.status(201).json(order);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid order data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create order" });
      }
    }
  });

  // Update order status
  app.patch("/api/orders/:id/status", async (req, res) => {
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

  // Get drink prices
  app.get("/api/drink-prices", async (req, res) => {
    try {
      const prices = await storage.getDrinkPrices();
      res.json(prices);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch drink prices" });
    }
  });

  // Update drink price
  app.put("/api/drink-prices/:drinkName", async (req, res) => {
    try {
      const { drinkName } = req.params;
      const { price } = z.object({ price: z.number().positive() }).parse(req.body);
      
      const updatedPrice = await storage.updateDrinkPrice(drinkName, price);
      res.json(updatedPrice);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid price", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update drink price" });
      }
    }
  });

  // Update drink image
  app.put("/api/drink-prices/:drinkName/image", async (req, res) => {
    try {
      const { drinkName } = req.params;
      const { imageUrl } = z.object({ imageUrl: z.string().nullable() }).parse(req.body);
      
      const updatedDrink = await storage.updateDrinkImage(drinkName, imageUrl);
      res.json(updatedDrink);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid image URL", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update drink image" });
      }
    }
  });

  // Upload drink image
  app.post("/api/upload-drink-image", upload.single('image'), async (req, res) => {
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

  // Get settings
  app.get("/api/settings/:key", async (req, res) => {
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

  // Update settings
  app.put("/api/settings/:key", async (req, res) => {
    try {
      const { key } = req.params;
      const { value } = z.object({ value: z.string() }).parse(req.body);
      
      const setting = await storage.setSetting(key, value);
      res.json(setting);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid setting value", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update setting" });
      }
    }
  });

  // Upload QR code image
  app.post("/api/upload-qr", upload.single('qrImage'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }
      
      // Save file path to settings
      const filePath = `/uploads/${req.file.filename}`;
      await storage.setSetting("payment_qr_image", filePath);
      
      res.json({ message: "QR code uploaded successfully", path: filePath });
    } catch (error) {
      res.status(500).json({ message: "Failed to upload QR code" });
    }
  });

  // Serve uploaded files
  app.use('/uploads', express.static(uploadDir));

  // Get order statistics
  app.get("/api/stats", async (req, res) => {
    try {
      const orders = await storage.getOrders();
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const todayOrders = orders.filter(order => {
        const orderDate = order.createdAt ? new Date(order.createdAt) : new Date();
        return orderDate >= today;
      });
      
      const stats = {
        pending: orders.filter(o => o.status === 'pending').length,
        preparing: orders.filter(o => o.status === 'preparing').length,
        completed: todayOrders.filter(o => o.status === 'completed').length,
        newcomers: orders.filter(o => o.isNewcomer && o.status !== 'completed').length,
      };
      
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch statistics" });
    }
  });

  // Export completed orders to Excel
  app.get("/api/export/completed-orders", async (req, res) => {
    try {
      const orders = await storage.getOrders();
      const drinkPrices = await storage.getDrinkPrices();
      const priceMap = Object.fromEntries(drinkPrices.map(dp => [dp.drinkName, parseFloat(dp.price)]));
      
      const completedOrders = [];
      const oatMilkPrice = await storage.getSetting('oat_milk_price').then(s => s ? parseFloat(s.value) : 1.0);

      for (const order of orders.filter(o => o.status === 'completed')) {
        const orderDate = order.createdAt ? new Date(order.createdAt) : new Date();
        // Convert to Malaysia Time (GMT+8)
        const malaysiaTime = new Date(orderDate.getTime() + (8 * 60 * 60 * 1000));
        const dateStr = malaysiaTime.toISOString().split('T')[0];
        const timeStr = malaysiaTime.toISOString().split('T')[1].split('.')[0];

        for (let i = 0; i < order.items.length; i++) {
          const itemName = order.items[i];
          const quantity = order.quantities[i];
          const basePrice = priceMap[itemName] || 0;
          const hasOatMilk = order.oatMilkItems?.includes(itemName) || false;
          const unitPrice = basePrice + (hasOatMilk ? oatMilkPrice : 0);
          const remark = order.remarks && order.remarks[i] ? order.remarks[i] : 'N/A';

          for (let j = 0; j < quantity; j++) {
            completedOrders.push({
              'Order ID': order.id.slice(-5),
              'Customer Name': order.customerName,
              'Phone Number': order.phoneNumber || 'N/A',
              'Drink Name': itemName,
              'Oat Milk': hasOatMilk ? 'Yes' : 'No',
              'Remark': remark,
              'Unit Price (RM)': unitPrice,
              'Is Newcomer': order.isNewcomer ? 'Yes' : 'No',
              'Order Date (MYT)': dateStr,
              'Order Time (MYT)': timeStr
            });
          }
        }
      }

      if (completedOrders.length === 0) {
        return res.status(404).json({ message: "No completed orders found" });
      }

      // Create workbook and worksheet
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(completedOrders);
      
      // Auto-size columns
      const colWidths = [
        { wch: 10 }, // Order ID
        { wch: 20 }, // Customer Name
        { wch: 15 }, // Phone Number
        { wch: 25 }, // Drink Name
        { wch: 10 }, // Oat Milk
        { wch: 25 }, // Remark
        { wch: 15 }, // Unit Price
        { wch: 12 }, // Is Newcomer
        { wch: 15 }, // Order Date
        { wch: 15 }  // Order Time
      ];
      ws['!cols'] = colWidths;

      XLSX.utils.book_append_sheet(wb, ws, "Completed Orders");

      // Generate buffer
      const excelBuffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      
      // Set headers for file download
      const filename = `completed-orders-${new Date().toISOString().split('T')[0]}.xlsx`;
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      
      res.send(excelBuffer);
    } catch (error) {
      console.error('Export error:', error);
      res.status(500).json({ message: "Failed to export completed orders" });
    }
  });

  // Verify password
  app.post("/api/verify-password", async (req, res) => {
    try {
      const { type, password } = z.object({ 
        type: z.enum(['barista', 'admin']), 
        password: z.string() 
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
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid request", errors: error.errors });
      } else {
        res.status(500).json({ message: "Verification failed" });
      }
    }
  });

  // Reset all orders
  app.post("/api/orders/reset", async (req, res) => {
    try {
      await storage.resetOrders();
      res.json({ message: "All orders have been reset" });
    } catch (error) {
      res.status(500).json({ message: "Failed to reset orders" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
