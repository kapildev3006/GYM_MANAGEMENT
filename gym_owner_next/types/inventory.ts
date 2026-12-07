export type InventoryCategory =
  | "Supplements"
  | "Beverages"
  | "Merchandise"
  | "Cleaning Supplies"
  | "Office Supplies"
  | "Accessories"
  | "Nutrition"
  | "Snacks"
  | "Miscellaneous";

export type InventoryUnit = "Box" | "Bottle" | "Piece";

export type InventoryStatus =
  | "In Stock"
  | "Low Stock"
  | "Out of Stock"
  | "Expired";

export type InventoryStatusFilter = "All" | "Low Stock" | "Expired";

export interface InventoryItem {
  id: string;
  itemName: string;
  category: InventoryCategory | string;
  quantity: number;
  unit: InventoryUnit | string;
  purchasePrice: number;
  sellingPrice?: number | null;
  supplier?: string | null;
  purchaseDate?: string | null;
  expiryDate?: string | null;
  minimumStock?: number | null;
}

export type InventoryFormInput = Omit<InventoryItem, "id">;

export function getInventoryStatus(
  item: InventoryItem,
  referenceNowMs: number,
): InventoryStatus {
  if (item.expiryDate && referenceNowMs) {
    const expMs = new Date(item.expiryDate).getTime();
    if (!Number.isNaN(expMs) && expMs < referenceNowMs) {
      return "Expired";
    }
  }
  if (item.quantity <= 0) return "Out of Stock";
  if (
    item.minimumStock !== undefined &&
    item.minimumStock !== null &&
    item.quantity <= item.minimumStock
  ) {
    return "Low Stock";
  }
  return "In Stock";
}
