export interface Memory {
  id: string;
  title: string | null;
  summary: string | null;
  status: string;
  type: string;
  createdAt: string;
  updatedAt: string;
  metadata?: Record<string, any>;
  containerTags?: string[];
}

export interface Pagination {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  limit: number;
}
