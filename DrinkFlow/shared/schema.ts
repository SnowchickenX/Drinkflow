import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  customerName: text("customer_name").notNull(),
  phoneNumber: text("phone_number"), // Optional phone number for newcomers
  items: text("items").array().notNull(),
  quantities: integer("quantities").array().notNull(),
  oatMilkItems: text("oat_milk_items").array().default([]), // Array of items with oat milk
  isNewcomer: boolean("is_newcomer").default(false),
  remarks: text("remarks").array().default([]), // Optional remarks for each drink
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const drinkPrices = pgTable("drink_prices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  drinkName: text("drink_name").notNull().unique(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  category: varchar("category", { length: 10 }).notNull(), // 'hot' or 'cold'
  imageUrl: text("image_url"), // Optional drink image
});

export const settings = pgTable("settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
});

export const insertDrinkPriceSchema = createInsertSchema(drinkPrices).omit({
  id: true,
});

export const insertSettingSchema = createInsertSchema(settings).omit({
  id: true,
});

export const orderStatusSchema = z.enum(["pending", "preparing", "completed"]);

export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;
export type InsertDrinkPrice = z.infer<typeof insertDrinkPriceSchema>;
export type DrinkPrice = typeof drinkPrices.$inferSelect;
export type InsertSetting = z.infer<typeof insertSettingSchema>;
export type Setting = typeof settings.$inferSelect;
export type OrderStatus = z.infer<typeof orderStatusSchema>;

export interface OrderWithItems {
  id: string;
  customerName: string;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
  }>;
  hasOatMilk: boolean;
  isNewcomer: boolean;
  total: string;
  status: OrderStatus;
  createdAt: Date | null;
}
