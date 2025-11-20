export enum ChangeOrderStatus {
  DRAFT = 'DRAFT',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED'
}

export interface Point {
  x: number;
  y: number;
}

export interface ChangeOrder {
  id: string;
  title: string;
  description: string;
  imageUrl: string; // Base64
  annotatedImageUrl?: string; // Base64 with drawings
  audioUrl?: string; // Base64
  transcription: string;
  priceEstimate: number;
  clientEmail: string;
  status: ChangeOrderStatus;
  createdAt: number;
  clientSignature?: string; // Base64 signature
}

export interface GeminiAnalysisResult {
  title: string;
  description: string;
  suggestedPriceRange: string;
}