export interface Role {
  id: number;
  name: string;
  description?: string;
  permissions?: any;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface User {
  id: number | null;
  email: string;
  password?: string;
  roles: Role[]; // Changed from single role string to roles array
  enterpriseId?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface AuthUser {
  id: number;
  email: string;
  roles: Role[]; // Changed from single role string to roles array
  enterpriseId?: number;
}

// Enterprise model
export interface Enterprise {
  id: number;
  name: string;
  address: string;
  website: string;
  logo: string;
  ownerId?: number;
  createdAt?: string;
  updatedAt?: string;
}

// API Key model
export interface ApiKey {
  id: number;
  name: string;
  keyHash?: string;
  isActive: boolean;
  userId: number;
  createdAt: string;
  updatedAt?: string;
}

export interface ApiKeyCreateRequest {
  name: string;
}

export interface ApiKeyResponse {
  id: number;
  name: string;
  createdAt: string;
  isActive: boolean;
}

// Invitation model
export interface Invitation {
  id: number;
  email: string;
  token: string;
  enterpriseId: number;
  invitedById: number;
  isUsed: boolean;
  expiresAt: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface InvitationResponse {
  id: number | null;
  email: string;
  role: string;
  enterpriseId: number;
  isUsed: boolean;
  expiresAt: Date;
  createdAt?: Date;
}