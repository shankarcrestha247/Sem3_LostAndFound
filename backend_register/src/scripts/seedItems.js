import pool from "../config/db.js";
import { initDb } from "../config/initDb.js";
import { createItem } from "../models/itemModel.js";

const sampleItems = [
  { title: "Black leather wallet", description: "Contains student ID and some cash", category: "Wallets & Bags", itemType: "lost", location: "Library", date: "2026-12-01" },
  { title: "Blue water bottle", description: "Steel bottle with a sticker on the side", category: "Accessories", itemType: "found", location: "Cafeteria", date: "2026-12-02" },
  { title: "iPhone with red case", description: "Screen is cracked at the corner", category: "Electronics", itemType: "lost", location: "Computer Lab", date: "2026-12-03" },
  { title: "Set of house keys", description: "Three keys on a green keychain", category: "Keys", itemType: "found", location: "Main Gate", date: "2026-12-05" },
  { title: "Grey hoodie", description: "Size M, has a small tear on the sleeve", category: "Clothing", itemType: "found", location: "Playground", date: "2026-12-06" },
  { title: "Scientific calculator", description: "Casio fx-991, name written on the back", category: "Electronics", itemType: "lost", location: "Library", date: "2026-12-08" },
  { title: "Citizenship card", description: "Found near the bus park, name starts with S", category: "Documents", itemType: "found", location: "Bus Park", date: "2026-12-09" },
  { title: "Black backpack", description: "Has notebooks and a pencil case inside", category: "Wallets & Bags", itemType: "lost", location: "Cafeteria", date: "2026-12-12" },
  { title: "Wireless earbuds", description: "White charging case with a scratch", category: "Electronics", itemType: "found", location: "Computer Lab", date: "2026-12-15" },
  { title: "Prescription glasses", description: "Black frame in a brown case", category: "Accessories", itemType: "lost", location: "Main Gate", date: "2026-12-18" },
];

async function seed() {
  try {
    await initDb();
    const { rows } = await pool.query("SELECT COUNT(*)::int AS count FROM items");
    if (rows[0].count > 0) {
      console.log("Items already exist, skipping sample data");
      return;
    }
    for (const item of sampleItems) {
      await createItem(item);
    }
    console.log(`Added ${sampleItems.length} sample items`);
  } catch (error) {
    console.error("Seeding failed:", error.message);
  } finally {
    await pool.end();
  }
}

seed();
