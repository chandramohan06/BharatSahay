import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { aiServiceClient } from '../services/aiService.client';
import {
  aiSearchSchema,
  aiQuerySchema,
  recommendationRequestSchema,
  semanticSearchSchema,
  interactionEventSchema,
} from '@bharatsahay/validation';
import {
  AuthoritativeEligibilitySummaryStatus,
  EligibilityDecision,
  SchemeStatus,
  SchemeVersionStatus,
} from '@bharatsahay/shared';
import { SchemeModel } from '../models/Scheme.model';
import { SchemeVersionModel } from '../models/SchemeVersion.model';
import { InteractionEventModel } from '../models/InteractionEvent.model';
import { eligibilityEngine } from '../services/eligibilityEngine.service';
import { ValidationError } from '../errors/AppError';
import { logger } from '../utils/logger';

export class AIController {
  async handleSearch(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parseResult = aiSearchSchema.safeParse(req.body);
      if (!parseResult.success) {
        throw new ValidationError('Invalid search request', parseResult.error.errors);
      }

      const { query, state, category, limit } = parseResult.data;
      const startTime = Date.now();
      const results = await aiServiceClient.search({ query, state, category, limit });
      const durationMs = Date.now() - startTime;

      logger.info(`AI Search executed: query="${query}", total=${results.totalResults}, duration=${durationMs}ms`);

      res.status(200).json({
        success: true,
        data: results,
      });
    } catch (error) {
      next(error);
    }
  }

  async handleQuery(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parseResult = aiQuerySchema.safeParse(req.body);
      if (!parseResult.success) {
        throw new ValidationError('Invalid AI query request', parseResult.error.errors);
      }

      const { query, language, conversationId } = parseResult.data;
      const startTime = Date.now();
      const response = await aiServiceClient.query({ query, language, conversationId });
      const durationMs = Date.now() - startTime;

      logger.info(
        `AI Query executed: query="${query}", grounded=${response.grounding.grounded}, citations=${response.citations.length}, duration=${durationMs}ms`
      );

      res.status(200).json({
        success: true,
        data: response,
      });
    } catch (error) {
      next(error);
    }
  }

  async handleHealth(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const aiHealth = await aiServiceClient.checkHealth();
      res.status(200).json({
        success: true,
        data: {
          service: 'ai-gateway',
          status: aiHealth ? 'connected' : 'degraded',
          aiService: aiHealth || { status: 'offline', message: 'Fallback to database search active' },
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Model 1 + Deterministic Eligibility Engine Bridge:
   * Fetches personalized ML recommendations and attaches authoritative rule-engine decisions.
   */
  async handleRecommendations(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parseResult = recommendationRequestSchema.safeParse(req.body);
      if (!parseResult.success) {
        throw new ValidationError('Invalid recommendation profile input', parseResult.error.errors);
      }

      const profile = parseResult.data;
      const mlResponse = await aiServiceClient.recommend(profile);

      const evalProfile: Record<string, unknown> = {};
      if (profile.age !== undefined) evalProfile.age = profile.age;
      if (profile.state) evalProfile.state = profile.state;
      if (profile.district) evalProfile.district = profile.district;
      if (profile.annualIncome !== undefined) evalProfile.annualIncome = profile.annualIncome;
      if (profile.occupation) evalProfile.occupation = profile.occupation;
      if (profile.farmerStatus !== undefined) evalProfile.farmerStatus = profile.farmerStatus;
      if (profile.disabilityStatus !== undefined) evalProfile.disabilityStatus = profile.disabilityStatus;
      if (profile.bplStatus !== undefined) evalProfile.bplStatus = profile.bplStatus;
      if (profile.consentSensitiveFields) {
        if (profile.gender) evalProfile.gender = profile.gender;
        if (profile.socialCategory) evalProfile.socialCategory = profile.socialCategory;
      }

      const mapStatus = (decision: EligibilityDecision): AuthoritativeEligibilitySummaryStatus => {
        if (decision === 'ELIGIBLE') return 'Eligible';
        if (decision === 'NEEDS_MORE_INFORMATION') return 'Potentially Eligible';
        if (decision === 'NOT_ELIGIBLE') return 'Not Eligible';
        return 'Insufficient Information';
      };

      const codes = mlResponse.recommendations.map((r) => r.schemeCode).filter(Boolean);
      const dbSchemes =
        codes.length > 0
          ? await SchemeModel.find({ schemeCode: { $in: codes }, status: SchemeStatus.PUBLISHED })
          : [];
      const versionIds = dbSchemes.map((s) => s.currentVersionId).filter(Boolean);
      const dbVersions =
        versionIds.length > 0
          ? await SchemeVersionModel.find({
              _id: { $in: versionIds },
              status: SchemeVersionStatus.APPROVED,
            })
          : [];

      const schemeMap = new Map(dbSchemes.map((s) => [s.schemeCode, s]));
      const versionMap = new Map(dbVersions.map((v) => [v._id.toString(), v]));

      const enriched = mlResponse.recommendations.map((rec) => {
        const sch = schemeMap.get(rec.schemeCode);
        const ver = sch?.currentVersionId ? versionMap.get(sch.currentVersionId.toString()) : undefined;
        if (!sch || !ver) {
          return rec;
        }
        const evalResult = eligibilityEngine.evaluate(evalProfile, sch, ver, { verifiedOnly: false });
        return {
          ...rec,
          authoritativeEligibility: {
            status: mapStatus(evalResult.status),
            rawDecision: evalResult.status,
            reasons: evalResult.reasons.slice(0, 4),
            missingFields: evalResult.missingInformation,
          },
        };
      });

      logger.info(
        `Personalized recommendations served: count=${enriched.length}, evaluated=${mlResponse.totalEvaluated}`
      );

      res.status(200).json({
        success: true,
        data: {
          ...mlResponse,
          recommendations: enriched,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Model 2: Multilingual Semantic Search (English, Hindi Devanagari, Romanized Hinglish)
   */
  async handleSemanticSearch(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parseResult = semanticSearchSchema.safeParse(req.body);
      if (!parseResult.success) {
        throw new ValidationError('Invalid semantic search request', parseResult.error.errors);
      }

      const result = await aiServiceClient.semanticSearch(parseResult.data);
      logger.info(
        `Semantic search served: lang=${result.detectedLanguage}, count=${result.totalResults}, backend=${result.indexBackend}`
      );

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Model 3 Architecture: Consent-validated, PII-stripped interaction event collection
   */
  async handleLogInteraction(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parseResult = interactionEventSchema.safeParse(req.body);
      if (!parseResult.success) {
        throw new ValidationError('Invalid interaction signal payload', parseResult.error.errors);
      }

      const { schemeCode, eventType, consentGranted, language, queryContext, rankPosition } = parseResult.data;
      const userId = (req as any).user?.id || 'anonymous';
      const sessionSalt = `${userId}:${new Date().toISOString().slice(0, 10)}`;
      const sessionHash = crypto.createHash('sha256').update(sessionSalt).digest('hex').slice(0, 32);
      const dedupHash = crypto
        .createHash('sha256')
        .update(`${sessionHash}:${schemeCode.toUpperCase()}:${eventType}`)
        .digest('hex');

      const existing = await InteractionEventModel.findOne({ dedupHash }).lean();
      if (!existing) {
        await InteractionEventModel.create({
          schemeCode: schemeCode.toUpperCase(),
          eventType,
          consentGranted,
          sessionHash,
          dedupHash,
          language,
          queryContext: queryContext ? queryContext.slice(0, 120) : undefined,
          rankPosition,
        });
      }

      res.status(201).json({
        success: true,
        data: {
          recorded: !existing,
          deduplicated: Boolean(existing),
          piiStripped: true,
          retentionDays: 90,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async handleRankingStatus(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const status = await aiServiceClient.getRankingStatus();
      res.status(200).json({
        success: true,
        data: status,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const aiController = new AIController();
