export interface Staff {
  id: string;
  name: string;
  role: string;
  shift: string;
  phone: string;
  email: string;
  dob?: string | null;
  imageUrl?: string | null;
  idProofUrl?: string | null;
}
