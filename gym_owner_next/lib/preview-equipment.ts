import type { Equipment } from "@/types/equipment";

export function buildPreviewEquipment(): Equipment[] {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  return [
    {
      id: "eq-1",
      machineName: "Commercial Treadmill T7X",
      equipmentType: "Cardio",
      brand: "Matrix Fitness",
      purchaseDate: new Date(now - 180 * dayMs).toISOString(),
      purchasePrice: 185000,
      status: "Active",
      location: "Cardio Section - Row A",
      warrantyExpiry: new Date(now + 540 * dayMs).toISOString(),
      supplier: "FitTech India",
      serialNumber: "MTX-77412",
    },
    {
      id: "eq-2",
      machineName: "Dual Adjustable Pulley Cable",
      equipmentType: "Strength",
      brand: "Technogym",
      purchaseDate: new Date(now - 240 * dayMs).toISOString(),
      purchasePrice: 240000,
      status: "Active",
      location: "Strength Zone",
      warrantyExpiry: new Date(now + 360 * dayMs).toISOString(),
      supplier: "Apex Gym Equipments",
      serialNumber: "TG-90218",
    },
    {
      id: "eq-3",
      machineName: "Olympic Hex Dumbbell Set (2.5-50kg)",
      equipmentType: "Free Weights",
      brand: "Rogue",
      purchaseDate: new Date(now - 310 * dayMs).toISOString(),
      purchasePrice: 115000,
      status: "Active",
      location: "Free Weights Bay",
    },
    {
      id: "eq-4",
      machineName: "Concept2 RowErg Model D",
      equipmentType: "Functional Training",
      brand: "Concept2",
      purchaseDate: new Date(now - 150 * dayMs).toISOString(),
      purchasePrice: 98000,
      status: "Under Maintenance",
      location: "Functional Turf",
      notes: "Quarterly chain lubrication scheduled",
    },
    {
      id: "eq-5",
      machineName: "Seated Leg Press 45°",
      equipmentType: "Strength",
      brand: "Hammer Strength",
      purchaseDate: new Date(now - 420 * dayMs).toISOString(),
      purchasePrice: 165000,
      status: "Under Repair",
      location: "Lower Body Zone",
      notes: "Linear bearing replacement ordered",
    },
  ];
}
