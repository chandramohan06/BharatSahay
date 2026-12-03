import { env } from '../config/env';
import { logger } from '../utils/logger';
import {
  IHealthStatus,
  IAISearchResponse,
  IAIQueryResponse,
  ISchemeSearchResult,
  ICitation,
  IQueryUnderstanding,
  IGroundingInfo,
  SchemeLevel,
  IRecommendationProfileInput,
  IRecommendationResponse,
  IMatchedSchemeRecommendation,
  ISemanticSearchResponse,
  IFeedbackRankingStatus,
} from '@bharatsahay/shared';
import type { SemanticSearchInput } from '@bharatsahay/validation';
import { SchemeModel } from '../models/Scheme.model';
import { SchemeVersionModel } from '../models/SchemeVersion.model';
import { SourceModel } from '../models/Source.model';

export class AIServiceClient {
  private baseUrl: string;
  private timeoutMs: number;

  constructor(baseUrl: string = env.AI_SERVICE_URL, timeoutMs: number = env.AI_REQUEST_TIMEOUT_MS || 15000) {
    this.baseUrl = baseUrl;
    this.timeoutMs = timeoutMs;
  }

  async checkHealth(): Promise<IHealthStatus | null> {
    try {
      const response = await fetch(`${this.baseUrl}/health`, {
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (!response.ok) {
        throw new Error(`AI service responded with HTTP status ${response.status}`);
      }
      const data = (await response.json()) as IHealthStatus;
      return data;
    } catch (error) {
      logger.warn('Failed to contact Python AI service health check:', error);
      return null;
    }
  }

  async search(params: {
    query: string;
    state?: string;
    category?: string;
    limit?: number;
  }): Promise<IAISearchResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(this.timeoutMs),
        body: JSON.stringify({
          query: params.query,
          state: params.state,
          category: params.category,
          limit: params.limit || 10,
        }),
      });

      if (!response.ok) {
        throw new Error(`AI service /search failed with status ${response.status}`);
      }

      const raw = await response.json();
      return this.normalizeSearchResponse(raw, params.query);
    } catch (error) {
      logger.warn('AI service /search error, falling back to database retrieval:', error);
      return this.fallbackSearch(params.query, params.limit || 10);
    }
  }

  async query(params: {
    query: string;
    language?: string;
    conversationId?: string;
  }): Promise<IAIQueryResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(this.timeoutMs),
        body: JSON.stringify({
          query: params.query,
          language: params.language || 'auto',
          conversation_id: params.conversationId,
        }),
      });

      if (!response.ok) {
        throw new Error(`AI service /query failed with status ${response.status}`);
      }

      const raw = await response.json();
      return this.normalizeQueryResponse(raw, params.query);
    } catch (error) {
      logger.warn('AI service /query error, falling back to database-backed response:', error);
      return this.fallbackQuery(params.query);
    }
  }

  /**
   * Model 1: Personalized Scheme Recommendation via Python AI Service (with safe DB fallback)
   */
  async recommend(profile: IRecommendationProfileInput): Promise<IRecommendationResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/recommendations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
        signal: AbortSignal.timeout(this.timeoutMs),
      });

      if (!response.ok) {
        throw new Error(`AI service /recommendations failed with status ${response.status}`);
      }

      const raw: any = await response.json();
      const recommendations: IMatchedSchemeRecommendation[] = Array.isArray(raw.recommendations)
        ? raw.recommendations.map((r: any) => ({
            schemeId: r.scheme_id || r.schemeId || '',
            schemeCode: r.scheme_code || r.schemeCode || '',
            schemeName: r.scheme_name || r.schemeName || '',
            ministry: r.ministry || 'Government of India',
            category: r.category || 'General',
            level: r.level || SchemeLevel.CENTRAL,
            state: r.state ?? undefined,
            relevanceScore: Number(r.relevance_score ?? r.relevanceScore ?? 0),
            relevanceStatus: r.relevance_status || r.relevanceStatus || 'Requires More Information',
            explanation: r.explanation || '',
            matchedConditions: r.matched_conditions || r.matchedConditions || [],
            unmatchedConditions: r.unmatched_conditions || r.unmatchedConditions || [],
            missingProfileFields: r.missing_profile_fields || r.missingProfileFields || [],
            officialUrl: r.official_url || r.officialUrl || 'https://india.gov.in',
            citations: Array.isArray(r.citations) ? r.citations.map((c: any) => this.normalizeCitation(c)) : [],
          }))
        : [];

      return {
        modelVersion: raw.model_version || raw.modelVersion || 'model1-tfidf-profile-v1.0',
        modelBackend: raw.model_backend || raw.modelBackend || 'scikit-learn-tfidf-cosine',
        thresholdApplied: Number(raw.threshold_applied ?? raw.thresholdApplied ?? 0.15),
        totalEvaluated: Number(raw.total_evaluated ?? raw.totalEvaluated ?? recommendations.length),
        recommendations,
        disclaimer:
          raw.disclaimer ||
          'Recommendations rank topical relevance only. Verify final status via the Deterministic Eligibility Engine.',
        fallbackUsed: Boolean(raw.fallback_used ?? raw.fallbackUsed ?? false),
      };
    } catch (error) {
      logger.warn('AI service /recommendations offline or errored; switching to MongoDB rule-keyword fallback:', error);
      return this.fallbackRecommend(profile);
    }
  }

  /**
   * Model 2: Multilingual Semantic Search (English, Hindi Devanagari, Romanized Hinglish)
   */
  async semanticSearch(params: SemanticSearchInput): Promise<ISemanticSearchResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/semantic-search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
        signal: AbortSignal.timeout(this.timeoutMs),
      });

      if (!response.ok) {
        throw new Error(`AI service /semantic-search failed with status ${response.status}`);
      }

      const raw: any = await response.json();
      const results = Array.isArray(raw.results)
        ? raw.results.map((r: any) => ({
            schemeId: r.scheme_id || r.schemeId || '',
            schemeCode: r.scheme_code || r.schemeCode || '',
            schemeName: r.scheme_name || r.schemeName || '',
            ministry: r.ministry || 'Government of India',
            category: r.category || 'General',
            level: r.level || SchemeLevel.CENTRAL,
            state: r.state ?? undefined,
            summary: r.summary || '',
            similarityScore: Number(r.similarity_score ?? r.similarityScore ?? 0),
            officialUrl: r.official_url || r.officialUrl || 'https://india.gov.in',
            matchedSnippet: r.matched_snippet || r.matchedSnippet,
            citations: Array.isArray(r.citations) ? r.citations.map((c: any) => this.normalizeCitation(c)) : [],
          }))
        : [];

      return {
        query: raw.query || params.query,
        detectedLanguage: raw.detected_language || raw.detectedLanguage || 'en',
        expandedQuery: raw.expanded_query || raw.expandedQuery,
        modelName: raw.model_name || raw.modelName || 'bharatsahay-multilingual-hinglish-dense-v1',
        indexBackend: raw.index_backend || raw.indexBackend || 'numpy-l2-cosine',
        fallbackUsed: Boolean(raw.fallback_used ?? raw.fallbackUsed ?? false),
        totalResults: Number(raw.total_results ?? raw.totalResults ?? results.length),
        results,
        latencyMs: raw.latency_ms ?? raw.latencyMs,
      };
    } catch (error) {
      logger.warn('AI service /semantic-search offline or errored; falling back to MongoDB search:', error);
      return this.fallbackSemanticSearch(params);
    }
  }

  /**
   * Model 3 Architecture Status (Explicitly reports untrained fallback status)
   */
  async getRankingStatus(): Promise<IFeedbackRankingStatus> {
    try {
      const response = await fetch(`${this.baseUrl}/ranking/status`, {
        signal: AbortSignal.timeout(Math.min(this.timeoutMs, 5000)),
      });
      if (!response.ok) {
        throw new Error(`AI service /ranking/status failed with status ${response.status}`);
      }
      const raw: any = await response.json();
      return {
        modelName: raw.model_name || raw.modelName || 'bharatsahay-feedback-ltr-architecture',
        modelVersion: raw.model_version || raw.modelVersion || 'ltr_v0_untrained',
        isTrained: Boolean(raw.is_trained ?? raw.isTrained ?? false),
        fallbackActive: Boolean(raw.fallback_active ?? raw.fallbackActive ?? true),
        fallbackTarget: raw.fallback_target || raw.fallbackTarget || 'Model 1 (PersonalizedSchemeRecommender)',
        retentionDays: Number(raw.retention_days ?? raw.retentionDays ?? 90),
        piiExcluded: Boolean(raw.pii_excluded ?? raw.piiExcluded ?? true),
        consentRequired: Boolean(raw.consent_required ?? raw.consentRequired ?? true),
        offlineMetricsSpec: raw.offline_metrics_spec || raw.offlineMetricsSpec || ['NDCG@5', 'NDCG@10', 'MRR'],
        notes: raw.notes || 'Architecture prepared; safe fallback to Model 1 active.',
      };
    } catch {
      return {
        modelName: 'bharatsahay-feedback-ltr-architecture',
        modelVersion: 'ltr_v0_untrained',
        isTrained: false,
        fallbackActive: true,
        fallbackTarget: 'Model 1 (PersonalizedSchemeRecommender - TF-IDF + Structured Rules)',
        retentionDays: 90,
        piiExcluded: true,
        consentRequired: true,
        offlineMetricsSpec: ['NDCG@5', 'NDCG@10', 'MRR', 'CTR_at_K', 'Helpful_Ratio'],
        notes: 'AI service unreachable; untrained architecture specification reported cleanly.',
      };
    }
  }

  private async fallbackRecommend(profile: IRecommendationProfileInput): Promise<IRecommendationResponse> {
    const terms: string[] = [];
    if (profile.needs) terms.push(profile.needs);
    if (profile.occupation) terms.push(profile.occupation);
    if (profile.education) terms.push(profile.education);
    if (profile.farmerStatus) terms.push('farmer agriculture kisan');
    if (profile.disabilityStatus) terms.push('disability divyang pension');
    if (profile.bplStatus) terms.push('bpl housing welfare');
    const queryStr = terms.join(' ').trim() || profile.categoryFilter || 'welfare assistance';
    const limit = profile.limit || 10;

    const dbFilter: Record<string, any> = {
      status: 'PUBLISHED',
      schemeCode: { $not: /^SCHEME_E2E_/i },
    };
    if (profile.categoryFilter) {
      dbFilter.category = { $regex: profile.categoryFilter, $options: 'i' };
    }
    const tokens = queryStr.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((t) => t.length > 2);
    if (tokens.length > 0) {
      const rx = tokens.join('|');
      dbFilter.$or = [
        { name: { $regex: rx, $options: 'i' } },
        { description: { $regex: rx, $options: 'i' } },
        { category: { $regex: rx, $options: 'i' } },
      ];
    }

    const schemes = await SchemeModel.find(dbFilter).limit(limit).lean();
    const recommendations: IMatchedSchemeRecommendation[] = schemes.map((s: any, idx: number) => ({
      schemeId: s._id.toString(),
      schemeCode: s.schemeCode,
      schemeName: s.name,
      ministry: s.ministry,
      category: s.category,
      level: s.level,
      state: s.state,
      relevanceScore: Number(Math.max(0.4, 0.82 - idx * 0.04).toFixed(4)),
      relevanceStatus: profile.annualIncome !== undefined || profile.age !== undefined ? 'Requires More Information' : 'Requires More Information',
      explanation: `Matched via verified ${s.category} scheme catalog fallback. Confirm rules with deterministic eligibility check.`,
      matchedConditions: [],
      unmatchedConditions: [],
      missingProfileFields: profile.annualIncome === undefined ? ['annualIncome'] : [],
      officialUrl: 'https://india.gov.in',
      citations: [],
    }));

    return {
      modelVersion: 'fallback-mongo-keyword-v1',
      modelBackend: 'mongodb-published-fallback',
      thresholdApplied: profile.minScoreThreshold ?? 0.15,
      totalEvaluated: schemes.length,
      recommendations,
      disclaimer: 'Fallback mode used while Python ML service is unavailable. Final eligibility uses the Deterministic Eligibility Engine.',
      fallbackUsed: true,
    };
  }

  private async fallbackSemanticSearch(params: SemanticSearchInput): Promise<ISemanticSearchResponse> {
    const basic = await this.fallbackSearch(params.query, params.limit || 12);
    const filtered = basic.results.filter((item) => !item.schemeCode.startsWith('SCHEME_E2E_'));
    return {
      query: params.query,
      detectedLanguage: /[\u0900-\u097f]/.test(params.query) ? 'hi' : 'en',
      modelName: 'mongodb-regex-fallback',
      indexBackend: 'mongodb-fallback',
      fallbackUsed: true,
      totalResults: filtered.length,
      results: filtered.map((item) => ({
        schemeId: item.schemeId,
        schemeCode: item.schemeCode,
        schemeName: item.schemeName,
        ministry: item.ministry,
        category: item.category,
        level: item.level,
        state: item.state,
        summary: item.summary,
        similarityScore: item.relevanceScore,
        officialUrl: item.officialUrl,
        citations: item.citations,
      })),
    };
  }

  private normalizeCitation(c: any): ICitation {
    return {
      citationId: c.citation_id || c.citationId || 'cite-0',
      schemeId: c.scheme_id || c.schemeId || '',
      schemeName: c.scheme_name || c.schemeName || '',
      sourceId: c.source_id || c.sourceId || '',
      sourceUrl: c.source_url || c.sourceUrl || '',
      section: c.section || '',
      pageNumber: c.page_number ?? c.pageNumber ?? undefined,
      evidenceText: c.evidence_text || c.evidenceText || '',
    };
  }

  private normalizeSchemeResult(s: any): ISchemeSearchResult {
    return {
      schemeId: s.scheme_id || s.schemeId || s.id || '',
      schemeCode: s.scheme_code || s.schemeCode || '',
      schemeName: s.scheme_name || s.schemeName || s.name || '',
      shortName: s.short_name || s.shortName,
      ministry: s.ministry || 'Government of India',
      category: s.category || 'General',
      level: (s.level as SchemeLevel) || 'CENTRAL',
      state: s.state,
      summary: s.summary || s.description || '',
      relevanceScore: s.relevance_score ?? s.relevanceScore ?? 1.0,
      matchedCriteria: s.matched_criteria || s.matchedCriteria || [],
      officialUrl: s.official_url || s.officialUrl || '',
      citations: Array.isArray(s.citations) ? s.citations.map((c: any) => this.normalizeCitation(c)) : [],
    };
  }

  private normalizeSearchResponse(raw: any, originalQuery: string): IAISearchResponse {
    const qu = raw.query_understanding || raw.queryUnderstanding || {};
    const understanding: IQueryUnderstanding = {
      intent: qu.intent || 'SCHEME_DISCOVERY',
      language: qu.language || 'en',
      normalizedQuery: qu.normalized_query || qu.normalizedQuery || originalQuery,
      profile: {
        state: qu.profile?.state,
        district: qu.profile?.district,
        occupation: qu.profile?.occupation,
        age: qu.profile?.age,
        gender: qu.profile?.gender,
        annualIncome: qu.profile?.annual_income || qu.profile?.annualIncome,
        landHolding: qu.profile?.land_holding || qu.profile?.landHolding,
        socialCategory: qu.profile?.social_category || qu.profile?.socialCategory,
        employmentStatus: qu.profile?.employment_status || qu.profile?.employmentStatus,
        farmerStatus: qu.profile?.farmer_status || qu.profile?.farmerStatus,
        disabilityStatus: qu.profile?.disability_status || qu.profile?.disabilityStatus,
      },
      missingInformation: qu.missing_information || qu.missingInformation || [],
      confidence: qu.confidence || {},
    };

    const results: ISchemeSearchResult[] = Array.isArray(raw.results)
      ? raw.results.map((r: any) => this.normalizeSchemeResult(r))
      : [];

    return {
      query: raw.query || originalQuery,
      queryUnderstanding: understanding,
      results,
      totalResults: raw.total_results ?? raw.totalResults ?? results.length,
    };
  }

  private normalizeQueryResponse(raw: any, originalQuery: string): IAIQueryResponse {
    const qu = raw.query_understanding || raw.queryUnderstanding || {};
    const understanding: IQueryUnderstanding = {
      intent: qu.intent || 'SCHEME_DISCOVERY',
      language: qu.language || 'en',
      normalizedQuery: qu.normalized_query || qu.normalizedQuery || originalQuery,
      profile: {
        state: qu.profile?.state,
        district: qu.profile?.district,
        occupation: qu.profile?.occupation,
        age: qu.profile?.age,
        gender: qu.profile?.gender,
        annualIncome: qu.profile?.annual_income || qu.profile?.annualIncome,
        landHolding: qu.profile?.land_holding || qu.profile?.landHolding,
        socialCategory: qu.profile?.social_category || qu.profile?.socialCategory,
        employmentStatus: qu.profile?.employment_status || qu.profile?.employmentStatus,
        farmerStatus: qu.profile?.farmer_status || qu.profile?.farmerStatus,
        disabilityStatus: qu.profile?.disability_status || qu.profile?.disabilityStatus,
      },
      missingInformation: qu.missing_information || qu.missingInformation || [],
      confidence: qu.confidence || {},
    };

    const rawG = raw.grounding || {};
    const grounding: IGroundingInfo = {
      grounded: rawG.grounded ?? (rawG.level === 'grounded'),
      level: rawG.level || 'partially_grounded',
      evidenceCount: rawG.evidence_count ?? rawG.evidenceCount ?? 0,
      confidenceNotes: rawG.confidence_notes || rawG.confidenceNotes || undefined,
    };

    const matchedSchemes: ISchemeSearchResult[] = Array.isArray(raw.matched_schemes)
      ? raw.matched_schemes.map((s: any) => this.normalizeSchemeResult(s))
      : Array.isArray(raw.matchedSchemes)
        ? raw.matchedSchemes.map((s: any) => this.normalizeSchemeResult(s))
        : [];

    const citations: ICitation[] = Array.isArray(raw.citations)
      ? raw.citations.map((c: any) => this.normalizeCitation(c))
      : [];

    return {
      answer: raw.answer || 'No grounded answer could be generated from available evidence.',
      queryUnderstanding: understanding,
      matchedSchemes,
      citations,
      missingInformation: raw.missing_information || raw.missingInformation || [],
      grounding,
      disclaimer: raw.disclaimer || 'Official government terms apply. Verify directly before application.',
    };
  }

  /**
   * Graceful fallback search directly querying published schemes from MongoDB
   */
  async fallbackSearch(query: string, limit: number = 10): Promise<IAISearchResponse> {
    const tokens = query
      .toLowerCase()
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 2);

    const regexQuery = tokens.length > 0 ? tokens.join('|') : query;

    const schemes = await SchemeModel.find({
      status: 'PUBLISHED',
      $or: [
        { name: { $regex: regexQuery, $options: 'i' } },
        { description: { $regex: regexQuery, $options: 'i' } },
        { category: { $regex: regexQuery, $options: 'i' } },
      ],
    }).limit(limit);

    const results: ISchemeSearchResult[] = [];
    for (const s of schemes) {
      let officialUrl = 'https://india.gov.in';
      if (s.currentVersionId) {
        const v = await SchemeVersionModel.findById(s.currentVersionId);
        if (v?.officialSources?.[0]?.sourceId) {
          const src = await SourceModel.findOne({ sourceId: v.officialSources[0].sourceId });
          if (src?.officialUrl) officialUrl = src.officialUrl;
        }
      }

      results.push({
        schemeId: s._id.toString(),
        schemeCode: s.schemeCode,
        schemeName: s.name,
        shortName: s.shortName,
        ministry: s.ministry,
        category: s.category,
        level: s.level,
        state: s.state,
        summary: s.benefitSummary || s.description.slice(0, 200),
        relevanceScore: 0.85,
        officialUrl,
        citations: [],
      });
    }

    return {
      query,
      queryUnderstanding: {
        intent: 'SCHEME_DISCOVERY',
        language: 'en',
        normalizedQuery: query,
        profile: {},
        missingInformation: [],
        confidence: {},
      },
      results,
      totalResults: results.length,
    };
  }

  /**
   * Graceful fallback RAG answer synthesis directly from MongoDB published schemes
   */
  async fallbackQuery(query: string): Promise<IAIQueryResponse> {
    const searchRes = await this.fallbackSearch(query, 5);
    const matched = searchRes.results;

    if (matched.length === 0) {
      return {
        answer:
          'Based on the verified government records in the BharatSahay knowledge base, no matching published schemes were found for your query. Please consult your local district administrative portal or check the official scheme directory.',
        queryUnderstanding: searchRes.queryUnderstanding,
        matchedSchemes: [],
        citations: [],
        missingInformation: [],
        grounding: {
          grounded: false,
          level: 'insufficient_evidence',
          evidenceCount: 0,
          confidenceNotes: 'Zero matching published records found in database.',
        },
        disclaimer:
          'BharatSahay indexes only verified government records. Final decisions reside with government authorities.',
      };
    }

    const schemeNames = matched.map((s) => s.schemeName).join(', ');
    const answer = `Based on verified government records, the following published schemes may be relevant to your query: ${schemeNames}. Please review official guidelines and consult designated authorities to confirm personal eligibility.`;

    const citations: ICitation[] = matched.map((s, idx) => ({
      citationId: `cite-${idx + 1}`,
      schemeId: s.schemeId,
      schemeName: s.schemeName,
      sourceId: 'src-official',
      sourceUrl: s.officialUrl,
      section: 'Overview',
      evidenceText: s.summary,
    }));

    return {
      answer,
      queryUnderstanding: searchRes.queryUnderstanding,
      matchedSchemes: matched,
      citations,
      missingInformation: [],
      grounding: {
        grounded: true,
        level: 'partially_grounded',
        evidenceCount: matched.length,
        confidenceNotes: 'Generated via fallback rule-based search directly from published schemes.',
      },
      disclaimer:
        'BharatSahay indexes only verified government records. Final eligibility depends upon physical verification by authorities.',
    };
  }
}

export const aiServiceClient = new AIServiceClient();
