export type EquipmentStatus =
  | "Active"
  | "Under Maintenance"
  | "Under Repair"
  | "Damaged"
  | "Retired";

export type EquipmentStatusFilter =
  | "All"
  | "Active"
  | "Under Maintenance"
  | "Under Repair";

export interface Equipment {
  id: string;
  machineName: string;
  equipmentType: string;
  brand: string;
  purchaseDate: string;
  purchasePrice: number;
  status: EquipmentStatus;
  location: string;
  warrantyExpiry?: string | null;
  supplier?: string | null;
  serialNumber?: string | null;
  notes?: string | null;
}

export type EquipmentFormInput = Omit<Equipment, "id">;
