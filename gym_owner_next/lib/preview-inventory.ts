import type { InventoryItem } from "@/types/inventory";

export function buildPreviewInventory(): InventoryItem[] {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  return [
    {
      id: "inv-1",
      itemName: "Whey Isolate Protein (2kg)",
      category: "Supplements",
      quantity: 24,
      unit: "Box",
      purchasePrice: 3800,
      sellingPrice: 4999,
      supplier: "NutriCore Distributors",
      purchaseDate: new Date(now - 20 * dayMs).toISOString(),
      expiryDate: new Date(now + 180 * dayMs).toISOString(),
      minimumStock: 8,
    },
    {
      id: "inv-2",
      itemName: "Electrolyte Hydration Drink",
      category: "Beverages",
      quantity: 6,
      unit: "Bottle",
      purchasePrice: 65,
      sellingPrice: 110,
      supplier: "HydroFit Supply",
      purchaseDate: new Date(now - 10 * dayMs).toISOString(),
      expiryDate: new Date(now + 45 * dayMs).toISOString(),
      minimumStock: 12,
    },
    {
      id: "inv-3",
      itemName: "FitZone Gym T-Shirt (L)",
      category: "Merchandise",
      quantity: 35,
      unit: "Piece",
      purchasePrice: 320,
      sellingPrice: 699,
      supplier: "ActiveWear Co.",
      purchaseDate: new Date(now - 35 * dayMs).toISOString(),
      expiryDate: null,
      minimumStock: 10,
    },
    {
      id: "inv-4",
      itemName: "Pre-Workout Booster Batch #12",
      category: "Supplements",
      quantity: 4,
      unit: "Box",
      purchasePrice: 1400,
      sellingPrice: 2100,
      supplier: "NutriCore Distributors",
      purchaseDate: new Date(now - 120 * dayMs).toISOString(),
      expiryDate: new Date(now - 3 * dayMs).toISOString(),
      minimumStock: 5,
    },
    {
      id: "inv-5",
      itemName: "Lifting Chalk & Straps Pack",
      category: "Accessories",
      quantity: 0,
      unit: "Piece",
      purchasePrice: 250,
      sellingPrice: 450,
      supplier: "IronGrip Gear",
      purchaseDate: new Date(now - 60 * dayMs).toISOString(),
      expiryDate: null,
      minimumStock: 5,
    },
  ];
}
