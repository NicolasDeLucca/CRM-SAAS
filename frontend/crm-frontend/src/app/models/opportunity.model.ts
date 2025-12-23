export enum OpportunityStage {
  PREPARATION = 'preparation',
  PRESENTATION = 'presentation',
  NEGOTIATION = 'negotiation',
  SALE = 'sale',
  NO_SALE = 'no_sale'
}

// Lead/Opportunity model aligned with backend
export interface Lead {
  id: number | null;
  description: string;
  stage: OpportunityStage;
  estimatedValue?: number;
  expectedCloseDate?: string;
  accountId: number;
  createdAt?: string;
  updatedAt?: string;
}

// Extended interface for frontend compatibility with legacy templates
export interface Opportunity extends Lead {
  // Legacy field aliases for backward compatibility
  title?: string;        // Maps to description
  value?: number;        // Maps to estimatedValue  
  probability?: number;  // Frontend-only field
  closeDate?: string;    // Maps to expectedCloseDate
  contactId?: number;    // Frontend-only field
}

// Document model for Lead attachments
export interface Document {
  id: number;
  s3Key: string;
  s3Bucket: string;
  originalName: string;
  fileSize: number;
  mimeType: string;
  leadId: number;
  createdAt: string;
}

// Stage change tracking
export interface StageChange {
  id: number;
  fromStage?: OpportunityStage;
  toStage: OpportunityStage;
  description: string;
  leadId: number;
  changedById: number;
  changedAt: string;
}

export interface CreateLeadRequest {
  accountId: number;
  description: string;
  stage: OpportunityStage;
  estimatedValue?: number;
  expectedCloseDate?: string;
}

// Alias for backwards compatibility
export interface CreateOpportunityRequest extends CreateLeadRequest {}

export interface UpdateLeadRequest {
  description?: string;
  stage?: OpportunityStage;
  estimatedValue?: number;
  expectedCloseDate?: string;
}

// Alias for backwards compatibility
export interface UpdateOpportunityRequest extends UpdateLeadRequest {}

// Stage update request
export interface UpdateStageRequest {
  toStage: OpportunityStage;
  description: string;
  changedById: number;
}

// Stage change model for tracking stage transitions
export interface StageChange {
  id: number;
  fromStage?: OpportunityStage;
  toStage: OpportunityStage;
  description: string;
  leadId: number;
  changedById: number;
  changedAt: string;
}

// Document model for Lead attachments (backend structure)
export interface Document {
  id: number;
  s3Key: string;
  s3Bucket: string;
  originalName: string;
  fileSize: number;
  mimeType: string;
  leadId: number;
  createdAt: string;
}

// UI Document for frontend display
export interface UIDocument {
  id: number;
  name: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  uploadedAt: string;
  uploadedBy: string;
  leadId: number;
  url?: string;
}

export interface DocumentUploadRequest {
  name: string;
  file: File;
}