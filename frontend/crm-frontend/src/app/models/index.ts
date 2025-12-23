// Re-export all models for easy importing
export * from './account.model';
export * from './contact.model';
export * from './user.model';
export * from './opportunity.model';

// Common API response interfaces
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface PaginationParams {
  page: number;
  size: number;
}

// Common error interface
export interface ApiError {
  error: string;
  message?: string;
  statusCode?: number;
}