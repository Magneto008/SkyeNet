import { itemsData } from "../data/items.js";
import Vendor, { type VendorStockEntry } from "../models/vendor.js";
import { calculateVendorPrice, randomInt } from "./loot.service.js";

const VENDOR_ROTATION_MS = 60 * 60 * 1000; // 1 hour
const STOCK_SIZE = 6;

function generateStock(): VendorStockEntry[] {
  const pool = [...itemsData];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const current = pool[i];
    const swap = pool[j];
    if (current && swap) {
      pool[i] = swap;
      pool[j] = current;
    }
  }

  return pool.slice(0, STOCK_SIZE).map((item) => ({
    itemId: item.id,
    price: calculateVendorPrice(item),
    stock:
      item.rarity === "legendary"
        ? 1
        : item.rarity === "epic"
          ? randomInt(1, 2)
          : randomInt(2, 5),
  }));
}

export async function getVendor(forceRotate = false) {
  let doc = await Vendor.findOne({ key: "global" });
  const now = Date.now();

  if (!doc) {
    doc = await Vendor.create({
      key: "global",
      stock: generateStock(),
      lastRotated: now,
    });
    return doc;
  }

  if (forceRotate || now - doc.lastRotated >= VENDOR_ROTATION_MS) {
    doc.stock = generateStock();
    doc.lastRotated = now;
    await doc.save();
  }

  return doc;
}

export function nextRotationMs(lastRotated: number): number {
  return Math.max(0, VENDOR_ROTATION_MS - (Date.now() - lastRotated));
}
