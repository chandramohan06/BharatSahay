import { Request, Response, NextFunction } from 'express';
import { evaluateEligibilitySchema, checkEligibilityNaturalLanguageSchema } from '@bharatsahay/validation';
import { ValidationError, NotFoundError } from '../errors/AppError';
import { SchemeModel, ISchemeDocument } from '../models/Scheme.model';
import { SchemeVersionModel, ISchemeVersionDocument } from '../models/SchemeVersion.model';
import { eligibilityEngine } from '../services/eligibilityEngine.service';
import { aiServiceClient } from '../services/aiService.client';
import { logger } from '../utils/logger';
import { IUserEligibilityProfile } from '@bharatsahay/shared';
import mongoose from 'mongoose';

export class EligibilityController {
  /**
   * Deterministic evaluation of structured profile against a scheme.
   * Pure, instantaneous, 100% deterministic, zero LLM intervention.
   */
  async handleEvaluate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parseResult = evaluateEligibilitySchema.safeParse(req.body);
      if (!parseResult.success) {
        throw new ValidationError('Invalid eligibility evaluation payload', parseResult.error.errors);
      }

      const { schemeId, schemeVersionId, profile } = parseResult.data;

      // Locate scheme by ObjectId or schemeCode
      const scheme = await this.findScheme(schemeId);
      if (!scheme) {
        throw new NotFoundError(`Scheme not found with identifier "${schemeId}"`);
      }

      // Locate version
      let schemeVersion: ISchemeVersionDocument | null = null;
      if (schemeVersionId && mongoose.Types.ObjectId.isValid(schemeVersionId)) {
        schemeVersion = await SchemeVersionModel.findById(schemeVersionId);
      } else if (scheme.currentVersionId) {
        schemeVersion = await SchemeVersionModel.findById(scheme.currentVersionId);
      } else {
        schemeVersion = await SchemeVersionModel.findOne({
          schemeId: scheme._id,
          status: 'PUBLISHED',
        }).sort({ versionNumber: -1 });
      }

      if (!schemeVersion) {
        throw new NotFoundError(`No published version found for scheme "${scheme.schemeCode}"`);
      }

      const evaluation = eligibilityEngine.evaluate(profile, scheme, schemeVersion);

      // Audit without logging sensitive raw citizen profile
      logger.info(
        `Eligibility evaluation executed: id=${evaluation.evaluationId}, scheme=${scheme.schemeCode}, status=${evaluation.status}`
      );

      res.status(200).json({
        success: true,
        data: evaluation,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Natural Language Eligibility Check:
   * Hindi / English / Hinglish Query
   * → Phase 3 Profile Extraction
   * → Candidate Scheme Discovery
   * → Deterministic Eligibility Engine
   * → Grounded Explanation with Evidence Citations
   *
   * CRITICAL ARCHITECTURAL SAFETY:
   * The final eligibility decision MUST come from the deterministic engine.
   * The LLM can NEVER override this decision.
   */
  async handleCheck(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parseResult = checkEligibilityNaturalLanguageSchema.safeParse(req.body);
      if (!parseResult.success) {
        throw new ValidationError('Invalid natural language eligibility check request', parseResult.error.errors);
      }

      const { query, schemeId, language } = parseResult.data;

      // 1. Phase 3 Query Understanding & Profile Extraction
      let extractedProfile: IUserEligibilityProfile = {};
      let targetSchemeCode = schemeId;

      try {
        const aiResponse = await aiServiceClient.query({
          query,
          language: language || 'auto',
        });

        if (aiResponse.queryUnderstanding?.profile) {
          const p = aiResponse.queryUnderstanding.profile;
          if (p.state) extractedProfile.state = p.state;
          if (p.district) extractedProfile.district = p.district;
          if (p.occupation) extractedProfile.occupation = p.occupation;
          if (p.age) extractedProfile.age = p.age;
          if (p.gender) extractedProfile.gender = p.gender;
          if (p.annualIncome) extractedProfile.annualIncome = p.annualIncome;
          if (p.landHolding) extractedProfile.landHolding = p.landHolding;
          if (p.socialCategory) extractedProfile.socialCategory = p.socialCategory;
          if (p.employmentStatus) extractedProfile.employmentStatus = p.employmentStatus;
          if (p.farmerStatus) extractedProfile.farmerStatus = p.farmerStatus;
          if (p.disabilityStatus) extractedProfile.disabilityStatus = p.disabilityStatus;
        }

        // If no schemeId was explicitly provided, pick the top matching scheme from search
        if (!targetSchemeCode && aiResponse.matchedSchemes && aiResponse.matchedSchemes.length > 0) {
          targetSchemeCode = aiResponse.matchedSchemes[0].schemeCode || aiResponse.matchedSchemes[0].schemeId;
        }
      } catch (aiErr) {
        logger.warn('AI Service unavailable, utilizing deterministic heuristic attribute extractor', aiErr);
      }

      // Fallback NLP heuristic if AI Service missed some explicit attributes or was offline
      extractedProfile = this.enrichProfileWithHeuristics(query, extractedProfile);

      // If still no target scheme, infer from query or default to highest relevance scheme
      if (!targetSchemeCode) {
        targetSchemeCode = this.inferSchemeFromQuery(query);
      }

      const scheme = await this.findScheme(targetSchemeCode || 'PM-KISAN');
      if (!scheme) {
        throw new NotFoundError('Could not identify a target government scheme for eligibility evaluation.');
      }

      let schemeVersion: ISchemeVersionDocument | null = null;
      if (scheme.currentVersionId) {
        schemeVersion = await SchemeVersionModel.findById(scheme.currentVersionId);
      } else {
        schemeVersion = await SchemeVersionModel.findOne({
          schemeId: scheme._id,
          status: 'PUBLISHED',
        }).sort({ versionNumber: -1 });
      }

      if (!schemeVersion) {
        throw new NotFoundError(`No published version found for scheme "${scheme.schemeCode}"`);
      }

      // 2. RUN DETERMINISTIC ELIGIBILITY ENGINE (Zero LLM Decision Making)
      const evaluation = eligibilityEngine.evaluate(extractedProfile, scheme, schemeVersion);

      // 3. Generate Grounded Explanation strictly bound to the engine's verdict
      const explanation = this.generateGroundedExplanation(evaluation);
      evaluation.explanation = explanation;

      logger.info(
        `NL Eligibility Check completed: query="${query.substring(0, 50)}...", scheme=${scheme.schemeCode}, status=${evaluation.status}`
      );

      res.status(200).json({
        success: true,
        data: evaluation,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Retrieves verified eligibility rules for a scheme.
   */
  async handleGetSchemeRules(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const schemeId = req.params.id;
      const scheme = await this.findScheme(schemeId);
      if (!scheme) {
        throw new NotFoundError(`Scheme not found with identifier "${schemeId}"`);
      }

      const version = scheme.currentVersionId
        ? await SchemeVersionModel.findById(scheme.currentVersionId)
        : await SchemeVersionModel.findOne({ schemeId: scheme._id, status: 'PUBLISHED' }).sort({ versionNumber: -1 });

      if (!version) {
        throw new NotFoundError(`No published version found for scheme "${scheme.schemeCode}"`);
      }

      res.status(200).json({
        success: true,
        data: {
          schemeId: scheme._id,
          schemeCode: scheme.schemeCode,
          schemeName: scheme.name,
          versionNumber: version.versionNumber,
          eligibility: version.eligibility,
          officialSources: version.officialSources,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Finds a scheme by ObjectId or schemeCode.
   */
  private async findScheme(identifier: string): Promise<ISchemeDocument | null> {
    if (mongoose.Types.ObjectId.isValid(identifier)) {
      const byId = await SchemeModel.findById(identifier);
      if (byId) return byId;
    }
    return SchemeModel.findOne({
      $or: [
        { schemeCode: identifier.toUpperCase() },
        { name: { $regex: new RegExp(identifier, 'i') } },
        { shortName: { $regex: new RegExp(`^${identifier}$`, 'i') } },
      ],
    });
  }

  /**
   * Extracts user attributes with regex if AI service missed them or is offline.
   */
  private enrichProfileWithHeuristics(query: string, current: IUserEligibilityProfile): IUserEligibilityProfile {
    const enriched = { ...current };
    const qLower = query.toLowerCase();

    // State extraction
    const states = [
      'bihar', 'uttar pradesh', 'up', 'madhya pradesh', 'mp', 'rajasthan', 'maharashtra',
      'gujarat', 'punjab', 'haryana', 'karnataka', 'tamil nadu', 'kerala', 'west bengal',
      'odisha', 'jharkhand', 'assam', 'telangana', 'andhra pradesh'
    ];
    if (!enriched.state || !enriched.state.value) {
      for (const s of states) {
        const regex = new RegExp(`\\b${s}\\b`, 'i');
        if (regex.test(qLower)) {
          enriched.state = {
            value: s.charAt(0).toUpperCase() + s.slice(1),
            provenance: 'USER_STATED',
            raw: s,
          };
          break;
        }
      }
    }

    // Occupation & farmer extraction
    if (!enriched.occupation || !enriched.occupation.value) {
      if (/farmer|kisan|kisaan|krishi|kheti/i.test(qLower)) {
        enriched.occupation = { value: 'farmer', provenance: 'USER_STATED', raw: 'farmer' };
        enriched.farmerStatus = { value: true, provenance: 'USER_STATED', raw: 'true' };
      }
    }

    // Land holding extraction (e.g. "3 acre", "2 hectare", "3 एकड़")
    if (!enriched.landHolding || !enriched.landHolding.value) {
      const landMatch = qLower.match(/(\d+(?:\.\d+)?)\s*(acre|acres|hectare|hectares|एकड़|हेक्टेयर)/i);
      if (landMatch) {
        const num = parseFloat(landMatch[1]);
        const unit = /hectare|हेक्टेयर/i.test(landMatch[2]) ? 'hectare' : 'acre';
        enriched.landHolding = {
          value: { value: num, unit },
          provenance: 'USER_STATED',
          raw: landMatch[0],
        };
      }
    }

    // Income extraction (e.g. "₹2 lakh", "2 lakh", "200000", "2 लाख")
    if (!enriched.annualIncome || !enriched.annualIncome.value) {
      const incomeMatch = qLower.match(/(?:₹|rs\.?|income\s*|aamdani\s*)?(\d+(?:\.\d+)?)\s*(lakh|lac|crore|cr|लाख|thousand|k)?/i);
      if (incomeMatch && incomeMatch[1]) {
        let val = parseFloat(incomeMatch[1]);
        const mult = incomeMatch[2]?.toLowerCase();
        if (mult && ['lakh', 'lac', 'लाख'].includes(mult)) val *= 100000;
        else if (mult && ['crore', 'cr'].includes(mult)) val *= 10000000;
        else if (mult && ['thousand', 'k'].includes(mult)) val *= 1000;
        
        // Only set if reasonable income number
        if (val >= 1000) {
          enriched.annualIncome = {
            value: val,
            provenance: 'USER_STATED',
            raw: incomeMatch[0],
          };
        }
      }
    }

    // Age extraction (e.g. "age 62", "62 years", "62 saal", "62 varsh")
    if (!enriched.age || !enriched.age.value) {
      const ageMatch = qLower.match(/(?:age|umar|saal|varsh|years?\s*old)[\s:]*(\d{2})|(\d{2})[\s-]*(?:years?\s*old|saal|varsh)/i);
      const ageVal = ageMatch ? parseInt(ageMatch[1] || ageMatch[2], 10) : null;
      if (ageVal && ageVal >= 1 && ageVal <= 120) {
        enriched.age = {
          value: ageVal,
          provenance: 'USER_STATED',
          raw: String(ageVal),
        };
      }
    }

    return enriched;
  }

  /**
   * Infers candidate scheme from user query keywords if not explicit.
   */
  private inferSchemeFromQuery(query: string): string {
    const qLower = query.toLowerCase();
    if (/kisan|farmer|kheti|pm-?kisan|samman nidhi|land/i.test(qLower)) return 'PM-KISAN';
    if (/ayushman|pm-?jay|health card|hospital|swasthya/i.test(qLower)) return 'PM-JAY';
    if (/mgnrega|nrega|100 din|rozgar|employment/i.test(qLower)) return 'MGNREGA';
    if (/atal pension|apy|pension/i.test(qLower)) return 'APY';
    if (/awas|ghar|makaan|pmay/i.test(qLower)) return 'PMAY-G';
    return 'PM-KISAN';
  }

  /**
   * Generates a grounded, faithful explanation strictly matching deterministic evaluation results.
   */
  private generateGroundedExplanation(evaluation: any): string {
    const lines: string[] = [];

    if (evaluation.status === 'ELIGIBLE') {
      lines.push(`Determination: ELIGIBLE for ${evaluation.schemeName} (${evaluation.schemeCode}).`);
      lines.push('All verified official eligibility criteria were satisfied:');
      for (const r of evaluation.reasons) {
        lines.push(`  ${r}`);
      }
    } else if (evaluation.status === 'NOT_ELIGIBLE') {
      lines.push(`Determination: NOT ELIGIBLE for ${evaluation.schemeName} (${evaluation.schemeCode}).`);
      lines.push('One or more official requirements were not met:');
      for (const r of evaluation.reasons) {
        lines.push(`  ${r}`);
      }
    } else if (evaluation.status === 'NEEDS_MORE_INFORMATION') {
      lines.push(`Determination: ADDITIONAL INFORMATION REQUIRED for ${evaluation.schemeName} (${evaluation.schemeCode}).`);
      lines.push('To determine official eligibility safely without assumptions, please provide:');
      for (const m of evaluation.missingInformation) {
        lines.push(`  • ${m}`);
      }
      lines.push('Partially evaluated criteria:');
      for (const r of evaluation.reasons) {
        lines.push(`  ${r}`);
      }
    } else if (evaluation.status === 'INSUFFICIENT_VERIFIED_RULES') {
      lines.push(`Determination: INSUFFICIENT VERIFIED RULES for ${evaluation.schemeName}.`);
      lines.push('The government scheme knowledge base does not currently have verified deterministic rules for this scheme.');
    } else if (evaluation.status === 'RULE_CONFLICT') {
      lines.push(`Determination: OFFICIAL RULE CONFLICT.`);
      lines.push('Conflicting government criteria detected between official sources. Awaiting administrative review.');
    }

    return lines.join('\n');
  }
}

export const eligibilityController = new EligibilityController();
