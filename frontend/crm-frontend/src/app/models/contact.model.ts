export interface Contact {
  id: number | null;
  name?: string; // Made optional to match backend schema
  role?: string; // Made optional to match backend schema
  email?: string; // Made optional to match backend schema
  phone?: string;
  address?: string;
  accountId: number; // Made required to match backend
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateContactRequest {
  name?: string; // Made optional to match backend schema
  role?: string; // Made optional to match backend schema
  email?: string; // Made optional to match backend schema
  phone?: string;
  address?: string;
  accountId: number; // Required for contact creation
}

export interface UpdateContactRequest {
  name?: string;
  role?: string;
  email?: string;
  phone?: string;
  address?: string;
  accountId?: number;
}