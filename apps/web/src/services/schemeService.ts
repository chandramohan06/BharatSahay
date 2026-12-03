import { ApiService } from './api.service';
import {
  IScheme,
  ISource,
  ISchemeDocument,
  IIngestionJob,
  IAuditLog,
  ISchemeVersion,
  IAISearchResponse,
  IAIQueryResponse,
  IEligibilityEvaluationResponse,
  IDocumentRecord,
  IExtractedField,
  ISchemeFeedback,
  FeedbackCategory,
  FeedbackReviewStatus,
  IRecommendationProfileInput,
  IRecommendationResponse,
  ISemanticSearchResponse,
  IInteractionEventInput,
  IFeedbackRankingStatus,
} from '@bharatsahay/shared';

export interface ISchemeDetailsBundle {
  scheme: IScheme;
  currentVersion: ISchemeVersion | null;
  sources: ISource[];
  feedbackPolicy: {
    canSubmit: boolean;
    privateFeedbackAdminOnly: boolean;
  };
}

export interface SchemeQueryParams {
  state?: string;
  category?: string;
  level?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export const schemeService = {
  // Public Citizen APIs
  getPublicSchemes: async (params?: SchemeQueryParams): Promise<{ schemes: IScheme[]; pagination?: unknown }> => {
    const res = await ApiService.get<IScheme[]>('/schemes', params as Record<string, unknown>);
    return {
      schemes: res.data || [],
      pagination: (res as unknown as Record<string, unknown>).pagination,
    };
  },

  getPublicSchemeById: async (id: string): Promise<IScheme> => {
    const res = await ApiService.get<IScheme>(`/schemes/${id}`);
    if (!res.data) throw new Error('Scheme not found');
    return res.data;
  },

  getPublicSchemeDetails: async (id: string): Promise<ISchemeDetailsBundle> => {
    const res = await ApiService.get<ISchemeDetailsBundle>(`/schemes/${id}/details`);
    if (!res.data) throw new Error('Scheme details not found');
    return res.data;
  },

  submitSchemeFeedback: async (
    schemeIdOrCode: string,
    payload: { rating: number; category: FeedbackCategory; comment: string }
  ): Promise<{ id: string; reviewStatus: FeedbackReviewStatus; message?: string }> => {
    const res = await ApiService.post<{ id: string; reviewStatus: FeedbackReviewStatus }>(
      `/schemes/${schemeIdOrCode}/feedback`,
      payload
    );
    if (!res.data) throw new Error(res.error?.message || 'Failed to submit feedback');
    return { ...res.data, message: res.message };
  },

  getAdminSchemeFeedback: async (schemeIdOrCode: string): Promise<ISchemeFeedback[]> => {
    const res = await ApiService.get<ISchemeFeedback[]>(`/schemes/${schemeIdOrCode}/feedback`);
    return res.data || [];
  },

  updateAdminFeedbackReview: async (
    feedbackId: string,
    payload: { reviewStatus: FeedbackReviewStatus; adminNotes?: string }
  ): Promise<ISchemeFeedback> => {
    const res = await ApiService.patch<ISchemeFeedback>(`/admin/feedback/${feedbackId}`, payload);
    if (!res.data) throw new Error('Failed to update feedback review');
    return res.data;
  },

  getCategories: async (): Promise<string[]> => {
    const res = await ApiService.get<string[]>('/schemes/categories');
    return res.data || [];
  },

  getStates: async (): Promise<string[]> => {
    const res = await ApiService.get<string[]>('/schemes/states');
    return res.data || [];
  },

  // Admin Knowledge Base APIs
  getAdminSchemes: async (params?: SchemeQueryParams): Promise<IScheme[]> => {
    const res = await ApiService.get<IScheme[]>('/admin/schemes', params as Record<string, unknown>);
    return res.data || [];
  },

  getAdminSchemeById: async (id: string): Promise<IScheme & { versions: ISchemeVersion[] }> => {
    const res = await ApiService.get<IScheme & { versions: ISchemeVersion[] }>(`/admin/schemes/${id}`);
    if (!res.data) throw new Error('Scheme not found');
    return res.data;
  },

  createSchemeDraft: async (data: Record<string, unknown>): Promise<IScheme> => {
    const res = await ApiService.post<IScheme>('/admin/schemes', data);
    if (!res.data) throw new Error('Failed to create scheme draft');
    return res.data;
  },

  updateScheme: async (id: string, data: Record<string, unknown>): Promise<IScheme> => {
    const res = await ApiService.patch<IScheme>(`/admin/schemes/${id}`, data);
    if (!res.data) throw new Error('Failed to update scheme');
    return res.data;
  },

  createSchemeVersion: async (schemeId: string, data: Record<string, unknown>): Promise<ISchemeVersion> => {
    const res = await ApiService.post<ISchemeVersion>(`/admin/schemes/${schemeId}/versions`, data);
    if (!res.data) throw new Error('Failed to create scheme version');
    return res.data;
  },

  submitVersionForReview: async (schemeId: string, versionId: string): Promise<ISchemeVersion> => {
    const res = await ApiService.post<ISchemeVersion>(`/admin/schemes/${schemeId}/versions/${versionId}/submit`);
    if (!res.data) throw new Error('Failed to submit version for review');
    return res.data;
  },

  approveVersion: async (schemeId: string, versionId: string): Promise<ISchemeVersion> => {
    const res = await ApiService.post<ISchemeVersion>(`/admin/schemes/${schemeId}/versions/${versionId}/approve`);
    if (!res.data) throw new Error('Failed to approve version');
    return res.data;
  },

  publishScheme: async (schemeId: string): Promise<IScheme> => {
    const res = await ApiService.post<IScheme>(`/admin/schemes/${schemeId}/publish`);
    if (!res.data) throw new Error('Failed to publish scheme');
    return res.data;
  },

  archiveScheme: async (schemeId: string): Promise<IScheme> => {
    const res = await ApiService.post<IScheme>(`/admin/schemes/${schemeId}/archive`);
    if (!res.data) throw new Error('Failed to archive scheme');
    return res.data;
  },

  // Admin Source Management
  getAdminSources: async (): Promise<ISource[]> => {
    const res = await ApiService.get<ISource[]>('/admin/sources');
    return res.data || [];
  },

  createSource: async (data: Record<string, unknown>): Promise<ISource> => {
    const res = await ApiService.post<ISource>('/admin/sources', data);
    if (!res.data) throw new Error('Failed to create official source');
    return res.data;
  },

  verifySource: async (sourceId: string): Promise<ISource> => {
    const res = await ApiService.post<ISource>(`/admin/sources/${sourceId}/verify`);
    if (!res.data) throw new Error('Failed to verify source');
    return res.data;
  },

  // Admin Document & Ingestion APIs
  getAdminDocuments: async (): Promise<ISchemeDocument[]> => {
    const res = await ApiService.get<ISchemeDocument[]>('/admin/documents');
    return res.data || [];
  },

  ingestDocument: async (data: Record<string, unknown>): Promise<{ document: ISchemeDocument; isDuplicate: boolean }> => {
    const res = await ApiService.post<{ document: ISchemeDocument; isDuplicate: boolean }>('/admin/documents/ingest', data);
    if (!res.data) throw new Error('Failed to ingest document');
    return res.data;
  },

  getIngestionJobs: async (): Promise<IIngestionJob[]> => {
    const res = await ApiService.get<IIngestionJob[]>('/admin/ingestion/jobs');
    return res.data || [];
  },

  triggerIngestionJob: async (data: Record<string, unknown>): Promise<IIngestionJob> => {
    const res = await ApiService.post<IIngestionJob>('/admin/ingestion/jobs', data);
    if (!res.data) throw new Error('Failed to create ingestion job');
    return res.data;
  },

  // Admin Audit Trail
  getAuditLogs: async (): Promise<IAuditLog[]> => {
    const res = await ApiService.get<IAuditLog[]>('/admin/audit-logs');
    return res.data || [];
  },

  // Phase 3 AI Search & Grounded RAG APIs
  aiSearch: async (params: { query: string; state?: string; category?: string; limit?: number }): Promise<IAISearchResponse> => {
    const res = await ApiService.post<IAISearchResponse>('/ai/search', params);
    if (!res.data) throw new Error('Search failed');
    return res.data;
  },

  aiQuery: async (params: { query: string; language?: string; conversationId?: string }): Promise<IAIQueryResponse> => {
    const res = await ApiService.post<IAIQueryResponse>('/ai/query', params);
    if (!res.data) throw new Error('AI query failed');
    return res.data;
  },

  getRecommendations: async (profile: IRecommendationProfileInput): Promise<IRecommendationResponse> => {
    const res = await ApiService.post<IRecommendationResponse>('/ai/recommendations', profile);
    if (!res.data) throw new Error('Recommendation request failed');
    return res.data;
  },

  semanticSearch: async (params: {
    query: string;
    state?: string;
    category?: string;
    minSimilarity?: number;
    limit?: number;
  }): Promise<ISemanticSearchResponse> => {
    const res = await ApiService.post<ISemanticSearchResponse>('/ai/semantic-search', params);
    if (!res.data) throw new Error('Semantic search failed');
    return res.data;
  },

  logInteraction: async (payload: IInteractionEventInput): Promise<void> => {
    if (!payload.consentGranted) return;
    await ApiService.post('/ai/interactions', payload);
  },

  getRankingStatus: async (): Promise<IFeedbackRankingStatus> => {
    const res = await ApiService.get<IFeedbackRankingStatus>('/ai/ranking-status');
    if (!res.data) throw new Error('Unable to load ranking model status');
    return res.data;
  },

  // Phase 4 Deterministic Eligibility Engine APIs
  evaluateEligibility: async (params: {
    schemeId: string;
    schemeVersionId?: string;
    profile: Record<string, unknown>;
  }): Promise<IEligibilityEvaluationResponse> => {
    const res = await ApiService.post<IEligibilityEvaluationResponse>('/eligibility/evaluate', params);
    if (!res.data) throw new Error('Eligibility evaluation failed');
    return res.data;
  },

  checkEligibilityNL: async (params: {
    query: string;
    schemeId?: string;
    language?: string;
  }): Promise<IEligibilityEvaluationResponse> => {
    const res = await ApiService.post<IEligibilityEvaluationResponse>('/eligibility/check', params);
    if (!res.data) throw new Error('Natural language eligibility check failed');
    return res.data;
  },

  getSchemeRules: async (schemeId: string): Promise<Record<string, unknown>> => {
    const res = await ApiService.get<Record<string, unknown>>(`/eligibility/schemes/${schemeId}/rules`);
    if (!res.data) throw new Error('Failed to retrieve scheme rules');
    return res.data;
  },

  // Phase 5 Document Intelligence APIs
  uploadDocument: async (file: File): Promise<IDocumentRecord> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await ApiService.upload<IDocumentRecord>('/documents/upload', formData);
    if (!res.data) throw new Error(res.error?.message || res.message || 'Failed to upload document');
    return res.data;
  },

  getDocuments: async (params?: { status?: string; documentType?: string }): Promise<IDocumentRecord[]> => {
    const res = await ApiService.get<IDocumentRecord[]>('/documents', params as Record<string, unknown>);
    return res.data || [];
  },

  getDocumentById: async (id: string): Promise<IDocumentRecord> => {
    const res = await ApiService.get<IDocumentRecord>(`/documents/${id}`);
    if (!res.data) throw new Error('Document not found');
    return res.data;
  },

  processDocument: async (id: string): Promise<IDocumentRecord> => {
    const res = await ApiService.post<IDocumentRecord>(`/documents/${id}/process`);
    if (!res.data) throw new Error('Document processing failed');
    return res.data;
  },

  getDocumentExtraction: async (
    id: string
  ): Promise<{
    documentId: string;
    documentType: string;
    status: string;
    ocrConfidence: number;
    classificationConfidence: number;
    language?: string;
    extractedFields: Record<string, IExtractedField>;
    failureReason?: string;
  }> => {
    const res = await ApiService.get<{
      documentId: string;
      documentType: string;
      status: string;
      ocrConfidence: number;
      classificationConfidence: number;
      language?: string;
      extractedFields: Record<string, IExtractedField>;
      failureReason?: string;
    }>(`/documents/${id}/extraction`);
    if (!res.data) throw new Error('Failed to retrieve extraction');
    return res.data;
  },

  verifyDocumentFields: async (
    id: string,
    fields: Record<string, { confirmed: boolean; userEditedValue?: unknown }>
  ): Promise<{ document: IDocumentRecord; verifiedProfile: Record<string, unknown> }> => {
    const res = await ApiService.post<{ document: IDocumentRecord; verifiedProfile: Record<string, unknown> }>(
      `/documents/${id}/verify`,
      { fields }
    );
    if (!res.data) throw new Error('Verification failed');
    return res.data;
  },

  rejectDocument: async (id: string, reason?: string): Promise<IDocumentRecord> => {
    const res = await ApiService.post<IDocumentRecord>(`/documents/${id}/reject`, { reason });
    if (!res.data) throw new Error('Failed to reject document');
    return res.data;
  },

  deleteDocument: async (id: string): Promise<void> => {
    const res = await ApiService.delete(`/documents/${id}`);
    if (!res.success) throw new Error(res.error?.message || 'Failed to delete document');
  },

  evaluateDocumentEligibility: async (
    id: string,
    schemeId: string
  ): Promise<IEligibilityEvaluationResponse> => {
    const res = await ApiService.post<IEligibilityEvaluationResponse>(
      `/documents/${id}/evaluate-eligibility`,
      { schemeId }
    );
    if (!res.data) throw new Error('Eligibility evaluation failed');
    return res.data;
  },
};



