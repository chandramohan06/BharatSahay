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
  SchemeLevel
} from '@bharatsahay/shared';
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
