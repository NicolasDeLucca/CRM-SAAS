export interface Account {
  id: number | null;
  name: string;
  industry?: string;
  address?: string;
  employees?: number;
  website?: string;
  enterpriseId: number; // Added required field from backend
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateAccountRequest {
  name: string;
  enterpriseId: number; // Campo obligatorio agregado
  industry?: string;
  address?: string;
  employees?: number;
  website?: string;
}

export interface UpdateAccountRequest {
  name: string;
  industry?: string;
  address?: string;
  employees?: number;
  website?: string;
}