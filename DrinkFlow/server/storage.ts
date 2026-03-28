import { type Order, type InsertOrder, type DrinkPrice, type InsertDrinkPrice, type Setting, type InsertSetting, type OrderStatus } from "@shared/schema";
import { orders, drinkPrices, settings } from "@shared/schema";
import { db } from "./db";
import { eq, lte, and, sql } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // Orders
  getOrders(): Promise<Order[]>;
  getOrder(id: string): Promise<Order | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrderStatus(id: string, status: OrderStatus): Promise<Order | undefined>;
  
  // Drink Prices
  getDrinkPrices(): Promise<DrinkPrice[]>;
  getDrinkPrice(drinkName: string): Promise<DrinkPrice | undefined>;
  updateDrinkPrice(drinkName: string, price: number): Promise<DrinkPrice>;
  updateDrinkImage(drinkName: string, imageUrl: string | null): Promise<DrinkPrice>;
  
  // Settings
  getSetting(key: string): Promise<Setting | undefined>;
  setSetting(key: string, value: string): Promise<Setting>;

  // Reset
  resetOrders(): Promise<void>;
  deleteOrdersOlderThan(date: Date): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  constructor() {
    this.initializeDefaultPrices();
  }

  private async initializeDefaultPrices() {
    const defaultPrices = [
      { drinkName: "Latte", price: "7.00", category: "hot" },
      { drinkName: "Americano", price: "6.00", category: "hot" },
      { drinkName: "Matcha", price: "8.00", category: "hot" },
      { drinkName: "Chocolate", price: "8.00", category: "hot" },
      { drinkName: "Iced Latte", price: "8.00", category: "cold" },
      { drinkName: "Iced Americano", price: "7.00", category: "cold" },
      { drinkName: "Iced Matcha", price: "9.00", category: "cold" },
      { drinkName: "Iced Chocolate", price: "9.00", category: "cold" },
    ];

    for (const drink of defaultPrices) {
      const existing = await this.getDrinkPrice(drink.drinkName);
      if (!existing) {
        await db.insert(drinkPrices).values({
          drinkName: drink.drinkName,
          price: drink.price,
          category: drink.category as "hot" | "cold",
        });
      }
    }

    const defaultSettings = [
      { key: "oat_milk_price", value: "1.00" },
      { key: "barista_password", value: "cs123" },
      { key: "admin_password", value: "cs123" },
    ];

    for (const setting of defaultSettings) {
      const existing = await this.getSetting(setting.key);
      if (!existing) {
        await db.insert(settings).values(setting);
      }
    }
  }

  async getOrders(): Promise<Order[]> {
    return await db.select().from(orders).orderBy(sql`${orders.createdAt} DESC`);
  }

  async getOrder(id: string): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order;
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const [order] = await db.insert(orders).values(insertOrder).returning();
    return order;
  }

  async updateOrderStatus(id: string, status: OrderStatus): Promise<Order | undefined> {
    const [order] = await db.update(orders).set({ status }).where(eq(orders.id, id)).returning();
    return order;
  }

  async getDrinkPrices(): Promise<DrinkPrice[]> {
    return await db.select().from(drinkPrices);
  }

  async getDrinkPrice(drinkName: string): Promise<DrinkPrice | undefined> {
    const [price] = await db.select().from(drinkPrices).where(eq(drinkPrices.drinkName, drinkName));
    return price;
  }

  async updateDrinkPrice(drinkName: string, price: number): Promise<DrinkPrice> {
    const [updated] = await db.insert(drinkPrices)
      .values({ drinkName, price: price.toFixed(2), category: drinkName.toLowerCase().includes('iced') ? 'cold' : 'hot' })
      .onConflictDoUpdate({
        target: drinkPrices.drinkName,
        set: { price: price.toFixed(2) }
      })
      .returning();
    return updated;
  }

  async updateDrinkImage(drinkName: string, imageUrl: string | null): Promise<DrinkPrice> {
    const [updated] = await db.update(drinkPrices).set({ imageUrl }).where(eq(drinkPrices.drinkName, drinkName)).returning();
    return updated;
  }

  async getSetting(key: string): Promise<Setting | undefined> {
    const [setting] = await db.select().from(settings).where(eq(settings.key, key));
    return setting;
  }

  async setSetting(key: string, value: string): Promise<Setting> {
    const [setting] = await db.insert(settings)
      .values({ key, value })
      .onConflictDoUpdate({
        target: settings.key,
        set: { value }
      })
      .returning();
    return setting;
  }

  async resetOrders(): Promise<void> {
    await db.delete(orders);
  }

  async deleteOrdersOlderThan(date: Date): Promise<void> {
    await db.delete(orders).where(lte(orders.createdAt, date));
  }
}

export const storage = new DatabaseStorage();
