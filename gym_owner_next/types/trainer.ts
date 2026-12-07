export interface Trainer {
  id: string;
  name: string;
  specialization: string;
  assignedMembers: number;
  rating: number;
  dob?: string | null;
  imageUrl?: string | null;
  email: string;
  phone: string;
  experienceYears: number;
  about: string;
  certificates: string[];
}
