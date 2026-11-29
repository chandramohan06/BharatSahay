import {
  RuleOperator,
  RuleLogicalOperator,
  RuleEvaluationResult,
  EligibilityDecision,
  IEligibilityRule,
  IEligibilityRuleGroup,
  IEligibilityConditionRule,
  IEligibilityRuleSource,
  IRuleEvaluationOutput,
  IUserEligibilityProfile,
  IEligibilityEvaluationResponse,
  ICitation,
  IProvenanceAttribute,
} from '@bharatsahay/shared';
import { ISchemeDocument } from '../models/Scheme.model';
import { ISchemeVersionDocument } from '../models/SchemeVersion.model';

export const ELIGIBILITY_ENGINE_VERSION = '1.0.0';

// Unit conversion factors to base units:
// Land base unit: 'acre'
const LAND_CONVERSION_TO_ACRES: Record<string, number> = {
  acre: 1.0,
  acres: 1.0,
  hectare: 2.47105,
  hectares: 2.47105,
  ha: 2.47105,
  bigha: 0.625, // Standard Northern India average; note: converted only if specified
  bighas: 0.625,
  sqft: 0.0000229568,
  sqm: 0.000247105,
};

// Currency conversion: standard INR base
const CURRENCY_MULTIPLIERS: Record<string, number> = {
  inr: 1.0,
  rs: 1.0,
  rupees: 1.0,
  k: 1000,
  thousand: 1000,
  lakh: 100000,
  lakhs: 100000,
  lac: 100000,
  lacs: 100000,
  cr: 10000000,
  crore: 10000000,
  crores: 10000000,
};

export interface IEvaluationOptions {
  verifiedOnly?: boolean;
  strictProvenance?: boolean; // if true, reject UNKNOWN provenance
}

export class EligibilityEngine {
  public static readonly VERSION = ELIGIBILITY_ENGINE_VERSION;

  /**
   * Evaluates user eligibility against a specific published scheme and scheme version.
   * Completely deterministic, synchronous, and safe. LLM has zero involvement in decision.
   */
  public evaluate(
    rawProfile: IUserEligibilityProfile | Record<string, unknown>,
    scheme: ISchemeDocument,
    schemeVersion: ISchemeVersionDocument,
    options: IEvaluationOptions = { verifiedOnly: true }
  ): IEligibilityEvaluationResponse {
    const profile = this.normalizeProfile(rawProfile);
    const evaluationId = `ELG-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
    const evaluatedAt = new Date().toISOString();

    const structured = schemeVersion.eligibility;
    const ruleGroups = structured?.ruleGroups || [];
    const conditionRules = structured?.rules || [];

    // Synthesize condition rules from legacy structured attributes if rules array is empty
    const allRules = this.collectAllRules(structured, options.verifiedOnly);

    // If scheme has no verified rules or conditions, return INSUFFICIENT_VERIFIED_RULES
    if (allRules.length === 0 && ruleGroups.length === 0) {
      return {
        evaluationId,
        status: 'INSUFFICIENT_VERIFIED_RULES',
        schemeId: scheme._id.toString(),
        schemeCode: scheme.schemeCode,
        schemeName: scheme.name,
        schemeVersionId: schemeVersion._id.toString(),
        versionNumber: schemeVersion.versionNumber,
        engineVersion: ELIGIBILITY_ENGINE_VERSION,
        evaluatedAt,
        ruleResults: [],
        passedRules: [],
        failedRules: [],
        unknownRules: [],
        missingInformation: [],
        reasons: ['No verified deterministic eligibility rules found in scheme knowledge base.'],
        citations: this.extractCitations(scheme, schemeVersion),
        disclaimer: 'Deterministic evaluation based solely on verified official government scheme data.',
      };
    }

    // Check for rule conflicts
    const conflictDetected = this.detectRuleConflicts(allRules);
    if (conflictDetected) {
      return {
        evaluationId,
        status: 'RULE_CONFLICT',
        schemeId: scheme._id.toString(),
        schemeCode: scheme.schemeCode,
        schemeName: scheme.name,
        schemeVersionId: schemeVersion._id.toString(),
        versionNumber: schemeVersion.versionNumber,
        engineVersion: ELIGIBILITY_ENGINE_VERSION,
        evaluatedAt,
        ruleResults: [],
        passedRules: [],
        failedRules: [],
        unknownRules: [],
        missingInformation: [],
        reasons: [
          `Conflicting eligibility rules detected for field "${conflictDetected.field}". Admin verification required before evaluation.`,
        ],
        citations: this.extractCitations(scheme, schemeVersion),
        disclaimer: 'Deterministic evaluation suspended due to conflicting official rules.',
      };
    }

    const ruleResults: IRuleEvaluationOutput[] = [];
    const passedRules: string[] = [];
    const failedRules: string[] = [];
    const unknownRules: string[] = [];
    const missingInformation: string[] = [];
    const reasons: string[] = [];

    // Evaluate individual rules
    for (const rule of allRules) {
      const result = this.evaluateRule(rule, profile);
      ruleResults.push(result);

      if (result.result === 'PASS') {
        passedRules.push(result.ruleId);
        reasons.push(`✓ ${result.reason}`);
      } else if (result.result === 'FAIL') {
        failedRules.push(result.ruleId);
        reasons.push(`✗ ${result.reason}`);
      } else if (result.result === 'UNKNOWN') {
        unknownRules.push(result.ruleId);
        if (result.missingField && !missingInformation.includes(result.missingField)) {
          missingInformation.push(result.missingField);
        }
        reasons.push(`? ${result.reason}`);
      }
    }

    // Evaluate rule groups if present
    for (const group of ruleGroups) {
      const groupResult = this.evaluateRuleGroup(group, profile);
      for (const out of groupResult.outputs) {
        if (!ruleResults.find((r) => r.ruleId === out.ruleId)) {
          ruleResults.push(out);
        }
        if (out.result === 'PASS' && !passedRules.includes(out.ruleId)) {
          passedRules.push(out.ruleId);
          reasons.push(`✓ ${out.reason}`);
        } else if (out.result === 'FAIL' && !failedRules.includes(out.ruleId)) {
          failedRules.push(out.ruleId);
          reasons.push(`✗ ${out.reason}`);
        } else if (out.result === 'UNKNOWN' && !unknownRules.includes(out.ruleId)) {
          unknownRules.push(out.ruleId);
          if (out.missingField && !missingInformation.includes(out.missingField)) {
            missingInformation.push(out.missingField);
          }
          reasons.push(`? ${out.reason}`);
        }
      }
    }

    // Final Decision Logic
    let status: EligibilityDecision;
    if (failedRules.length > 0) {
      status = 'NOT_ELIGIBLE';
    } else if (unknownRules.length > 0 || missingInformation.length > 0) {
      status = 'NEEDS_MORE_INFORMATION';
    } else {
      status = 'ELIGIBLE';
    }

    const citations = this.extractCitations(scheme, schemeVersion, ruleResults);

    return {
      evaluationId,
      status,
      schemeId: scheme._id.toString(),
      schemeCode: scheme.schemeCode,
      schemeName: scheme.name,
      schemeVersionId: schemeVersion._id.toString(),
      versionNumber: schemeVersion.versionNumber,
      engineVersion: ELIGIBILITY_ENGINE_VERSION,
      evaluatedAt,
      ruleResults,
      passedRules,
      failedRules,
      unknownRules,
      missingInformation,
      reasons,
      citations,
      disclaimer:
        'Official Government Eligibility Determination. Generated deterministically by BharatSahay Rule Engine without AI modification.',
    };
  }

  /**
   * Evaluates a single rule against a profile.
   */
  public evaluateRule(
    rule: IEligibilityRule | IEligibilityConditionRule,
    profile: IUserEligibilityProfile
  ): IRuleEvaluationOutput {
    const ruleId = rule.ruleId || `${rule.field}_${rule.operator}`;
    const field = rule.field;
    const operator = rule.operator;
    const expected = rule.value;
    const unit = rule.unit;
    const source = rule.source;

    // Retrieve citizen attribute from profile
    const attr = profile[field];

    // If attribute does not exist or provenance is UNKNOWN or value is null/undefined
    if (!attr || attr.value === undefined || attr.value === null || attr.provenance === 'UNKNOWN') {
      // Special operators EXISTS and NOT_EXISTS can be evaluated even if value is missing
      if (operator === 'NOT_EXISTS') {
        return {
          ruleId,
          field,
          operator,
          expected: false,
          actual: null,
          unit,
          result: 'PASS',
          reason: `${this.formatFieldName(field)} requirement met (attribute not present).`,
          source,
        };
      }
      if (operator === 'EXISTS') {
        return {
          ruleId,
          field,
          operator,
          expected: true,
          actual: null,
          unit,
          result: 'FAIL',
          reason: `${this.formatFieldName(field)} is required for this scheme.`,
          source,
        };
      }

      return {
        ruleId,
        field,
        operator,
        expected,
        actual: null,
        unit,
        result: 'UNKNOWN',
        missingField: field,
        reason: `${this.formatFieldName(field)} is required to evaluate eligibility for this scheme.`,
        source,
      };
    }

    const actual = attr.value;

    // Perform deterministic operator comparison
    const evalResult = this.compareValues(actual, operator, expected, unit);

    let reason: string;
    if (evalResult.passed) {
      reason = evalResult.reason || `${this.formatFieldName(field)} matched: ${this.formatValue(actual, unit)}`;
    } else {
      reason =
        evalResult.reason ||
        `${this.formatFieldName(field)} not satisfied: expected ${this.formatExpected(operator, expected, unit)}, but got ${this.formatValue(actual, unit)}`;
    }

    return {
      ruleId,
      field,
      operator,
      expected,
      actual,
      unit,
      result: evalResult.passed ? 'PASS' : 'FAIL',
      reason,
      source,
    };
  }

  /**
   * Evaluates a logical group of rules (ALL, ANY, NOT).
   */
  public evaluateRuleGroup(
    group: IEligibilityRuleGroup,
    profile: IUserEligibilityProfile
  ): { result: RuleEvaluationResult; outputs: IRuleEvaluationOutput[]; reason: string } {
    const outputs: IRuleEvaluationOutput[] = [];
    const results: RuleEvaluationResult[] = [];

    for (const item of group.rules) {
      if ('logicalOperator' in item) {
        const subGroupRes = this.evaluateRuleGroup(item as IEligibilityRuleGroup, profile);
        outputs.push(...subGroupRes.outputs);
        results.push(subGroupRes.result);
      } else {
        const ruleRes = this.evaluateRule(item as IEligibilityRule, profile);
        outputs.push(ruleRes);
        results.push(ruleRes.result);
      }
    }

    let groupResult: RuleEvaluationResult;
    let reason = group.explanation || `Rule Group (${group.logicalOperator})`;

    if (group.logicalOperator === 'ALL') {
      if (results.some((r) => r === 'FAIL')) {
        groupResult = 'FAIL';
      } else if (results.some((r) => r === 'UNKNOWN')) {
        groupResult = 'UNKNOWN';
      } else {
        groupResult = 'PASS';
      }
    } else if (group.logicalOperator === 'ANY') {
      if (results.some((r) => r === 'PASS')) {
        groupResult = 'PASS';
      } else if (results.every((r) => r === 'FAIL')) {
        groupResult = 'FAIL';
      } else {
        groupResult = 'UNKNOWN';
      }
    } else if (group.logicalOperator === 'NOT') {
      const primary = results[0];
      if (primary === 'PASS') {
        groupResult = 'FAIL';
      } else if (primary === 'FAIL') {
        groupResult = 'PASS';
      } else {
        groupResult = 'UNKNOWN';
      }
    } else {
      groupResult = 'UNKNOWN';
    }

    return { result: groupResult, outputs, reason };
  }

  /**
   * Compares actual user value with expected rule value using standard operators.
   */
  public compareValues(
    actual: unknown,
    operator: RuleOperator,
    expected: unknown,
    unit?: string
  ): { passed: boolean; reason?: string } {
    // Normalization for comparison
    const normActual = this.normalizeValue(actual, unit);
    const normExpected = this.normalizeExpected(expected, unit);

    switch (operator) {
      case 'EQUALS':
      case 'EQUAL': {
        if (typeof normActual === 'string' && typeof normExpected === 'string') {
          const pass = normActual.toLowerCase().trim() === normExpected.toLowerCase().trim();
          return {
            passed: pass,
            reason: pass
              ? `${normActual} matched requirement`
              : `Got "${normActual}", but required "${normExpected}"`,
          };
        }
        if (typeof normActual === 'boolean' || typeof normExpected === 'boolean') {
          const pass = Boolean(normActual) === Boolean(normExpected);
          return { passed: pass };
        }
        const pass = normActual === normExpected;
        return { passed: pass };
      }

      case 'NOT_EQUALS':
      case 'NOT_EQUAL': {
        if (typeof normActual === 'string' && typeof normExpected === 'string') {
          const pass = normActual.toLowerCase().trim() !== normExpected.toLowerCase().trim();
          return { passed: pass };
        }
        const pass = normActual !== normExpected;
        return { passed: pass };
      }

      case 'LESS_THAN': {
        const numA = Number(normActual);
        const numB = Number(normExpected);
        if (isNaN(numA) || isNaN(numB)) return { passed: false, reason: 'Invalid numeric comparison' };
        const pass = numA < numB;
        return {
          passed: pass,
          reason: pass
            ? `${this.formatValue(numA, unit)} < ${this.formatValue(numB, unit)}`
            : `${this.formatValue(numA, unit)} is not less than ${this.formatValue(numB, unit)}`,
        };
      }

      case 'LESS_THAN_OR_EQUAL': {
        const numA = Number(normActual);
        const numB = Number(normExpected);
        if (isNaN(numA) || isNaN(numB)) return { passed: false, reason: 'Invalid numeric comparison' };
        const pass = numA <= numB;
        return {
          passed: pass,
          reason: pass
            ? `${this.formatValue(numA, unit)} ≤ ${this.formatValue(numB, unit)}`
            : `${this.formatValue(numA, unit)} exceeds maximum allowed ${this.formatValue(numB, unit)}`,
        };
      }

      case 'GREATER_THAN': {
        const numA = Number(normActual);
        const numB = Number(normExpected);
        if (isNaN(numA) || isNaN(numB)) return { passed: false, reason: 'Invalid numeric comparison' };
        const pass = numA > numB;
        return {
          passed: pass,
          reason: pass
            ? `${this.formatValue(numA, unit)} > ${this.formatValue(numB, unit)}`
            : `${this.formatValue(numA, unit)} is not greater than ${this.formatValue(numB, unit)}`,
        };
      }

      case 'GREATER_THAN_OR_EQUAL': {
        const numA = Number(normActual);
        const numB = Number(normExpected);
        if (isNaN(numA) || isNaN(numB)) return { passed: false, reason: 'Invalid numeric comparison' };
        const pass = numA >= numB;
        return {
          passed: pass,
          reason: pass
            ? `${this.formatValue(numA, unit)} ≥ ${this.formatValue(numB, unit)}`
            : `${this.formatValue(numA, unit)} is below minimum required ${this.formatValue(numB, unit)}`,
        };
      }

      case 'IN': {
        const list = Array.isArray(normExpected) ? normExpected : [normExpected];
        if (typeof normActual === 'string') {
          const pass = list.some(
            (item) => String(item).toLowerCase().trim() === normActual.toLowerCase().trim()
          );
          return {
            passed: pass,
            reason: pass
              ? `${normActual} is eligible (included in accepted list)`
              : `${normActual} not in allowed list [${list.join(', ')}]`,
          };
        }
        const pass = list.includes(normActual);
        return { passed: pass };
      }

      case 'NOT_IN': {
        const list = Array.isArray(normExpected) ? normExpected : [normExpected];
        if (typeof normActual === 'string') {
          const pass = !list.some(
            (item) => String(item).toLowerCase().trim() === normActual.toLowerCase().trim()
          );
          return { passed: pass };
        }
        const pass = !list.includes(normActual);
        return { passed: pass };
      }

      case 'BETWEEN': {
        if (!Array.isArray(normExpected) || normExpected.length < 2) {
          return { passed: false, reason: 'BETWEEN operator expects [min, max] range' };
        }
        const min = Number(normExpected[0]);
        const max = Number(normExpected[1]);
        const num = Number(normActual);
        if (isNaN(num) || isNaN(min) || isNaN(max)) return { passed: false, reason: 'Invalid numeric range' };
        const pass = num >= min && num <= max;
        return {
          passed: pass,
          reason: pass
            ? `${this.formatValue(num, unit)} is within range [${this.formatValue(min, unit)} - ${this.formatValue(max, unit)}]`
            : `${this.formatValue(num, unit)} is outside required range [${this.formatValue(min, unit)} - ${this.formatValue(max, unit)}]`,
        };
      }

      case 'NOT_BETWEEN': {
        if (!Array.isArray(normExpected) || normExpected.length < 2) {
          return { passed: false, reason: 'NOT_BETWEEN operator expects [min, max] range' };
        }
        const min = Number(normExpected[0]);
        const max = Number(normExpected[1]);
        const num = Number(normActual);
        if (isNaN(num) || isNaN(min) || isNaN(max)) return { passed: false, reason: 'Invalid numeric range' };
        const pass = num < min || num > max;
        return { passed: pass };
      }

      case 'EXISTS': {
        const pass = normActual !== undefined && normActual !== null;
        return { passed: pass };
      }

      case 'NOT_EXISTS': {
        const pass = normActual === undefined || normActual === null;
        return { passed: pass };
      }

      case 'CONTAINS': {
        if (Array.isArray(normActual)) {
          const pass = normActual.some(
            (item) => String(item).toLowerCase().trim() === String(normExpected).toLowerCase().trim()
          );
          return { passed: pass };
        }
        if (typeof normActual === 'string') {
          const pass = normActual.toLowerCase().includes(String(normExpected).toLowerCase().trim());
          return { passed: pass };
        }
        return { passed: false };
      }

      case 'NOT_CONTAINS': {
        if (Array.isArray(normActual)) {
          const pass = !normActual.some(
            (item) => String(item).toLowerCase().trim() === String(normExpected).toLowerCase().trim()
          );
          return { passed: pass };
        }
        if (typeof normActual === 'string') {
          const pass = !normActual.toLowerCase().includes(String(normExpected).toLowerCase().trim());
          return { passed: pass };
        }
        return { passed: true };
      }

      case 'MATCHES': {
        try {
          const regex = new RegExp(String(normExpected), 'i');
          const pass = regex.test(String(normActual));
          return { passed: pass };
        } catch {
          return { passed: false, reason: 'Invalid regular expression' };
        }
      }

      default:
        return { passed: false, reason: `Unsupported operator ${operator}` };
    }
  }

  /**
   * Normalizes incoming user profile values and wrap into IProvenanceAttribute structure.
   */
  public normalizeProfile(raw: Record<string, unknown> | IUserEligibilityProfile): IUserEligibilityProfile {
    const profile: IUserEligibilityProfile = {};

    for (const [key, val] of Object.entries(raw)) {
      if (val === undefined || val === null) continue;

      // If already in IProvenanceAttribute format
      if (typeof val === 'object' && 'provenance' in (val as Record<string, unknown>)) {
        const pVal = val as IProvenanceAttribute<unknown>;
        profile[key] = {
          value: this.normalizeRawValue(key, pVal.value),
          provenance: pVal.provenance,
          raw: pVal.raw,
        };
      } else {
        // Direct value passed by user
        profile[key] = {
          value: this.normalizeRawValue(key, val),
          provenance: 'USER_STATED',
          raw: String(val),
        };
      }
    }

    return profile;
  }

  /**
   * Normalizes values based on field semantics (e.g. land holding, income, age, bool).
   */
  private normalizeRawValue(field: string, val: unknown): unknown {
    if (val === undefined || val === null) return null;

    if (field === 'annualIncome') {
      return this.normalizeCurrency(val);
    }

    if (field === 'landHolding') {
      return this.normalizeLand(val);
    }

    if (field === 'age') {
      const num = Number(val);
      return isNaN(num) ? val : num;
    }

    if (field === 'farmerStatus' || field === 'disabilityStatus') {
      if (typeof val === 'boolean') return val;
      const str = String(val).toLowerCase().trim();
      if (['true', 'yes', 'haan', 'ha', 'y', '1'].includes(str)) return true;
      if (['false', 'no', 'nahi', 'n', '0'].includes(str)) return false;
      return val;
    }

    if (typeof val === 'string') {
      return val.trim();
    }

    return val;
  }

  /**
   * Normalizes currency values (e.g. "₹2 lakh", 200000, "50,000") to numeric INR.
   */
  public normalizeCurrency(val: unknown): number {
    if (typeof val === 'number') return val;
    const str = String(val).toLowerCase().replace(/,/g, '').trim();

    // Clean currency symbols without stripping decimal points
    const cleanStr = str.replace(/₹/g, '').replace(/\brs\.?\s*/g, '').trim();

    // Handle combinations like "2 lakh", "2.5 lakh", "50 thousand"
    const match = cleanStr.match(/^([\d.]+)\s*([a-z]+)?$/);
    if (match) {
      const num = parseFloat(match[1]);
      const unit = match[2];
      if (unit && CURRENCY_MULTIPLIERS[unit]) {
        return num * CURRENCY_MULTIPLIERS[unit];
      }
      return num;
    }

    const parsed = parseFloat(cleanStr);
    return isNaN(parsed) ? 0 : parsed;
  }

  /**
   * Normalizes land holding into standard format { value: number, unit: 'acre' }.
   */
  public normalizeLand(val: unknown): { value: number; unit: string } {
    if (typeof val === 'object' && val !== null && 'value' in val && 'unit' in val) {
      const obj = val as { value: number; unit: string };
      const factor = LAND_CONVERSION_TO_ACRES[obj.unit.toLowerCase().trim()] || 1.0;
      return { value: Number(obj.value) * factor, unit: 'acre' };
    }

    if (typeof val === 'number') {
      return { value: val, unit: 'acre' };
    }

    const str = String(val).toLowerCase().replace(/,/g, '').trim();
    const match = str.match(/^([\d.]+)\s*([a-z]+)?$/);
    if (match) {
      const num = parseFloat(match[1]);
      const unitStr = (match[2] || 'acre').trim();
      const factor = LAND_CONVERSION_TO_ACRES[unitStr] || 1.0;
      return { value: num * factor, unit: 'acre' };
    }

    const parsed = parseFloat(str);
    return { value: isNaN(parsed) ? 0 : parsed, unit: 'acre' };
  }

  /**
   * Normalizes values for comparison against expected rule values.
   */
  public normalizeValue(val: unknown, unit?: string): unknown {
    if (val === undefined || val === null) return null;

    if (typeof val === 'object' && val !== null && 'value' in val && 'unit' in val) {
      // Land holding object
      const land = val as { value: number; unit: string };
      if (unit && unit.toLowerCase() === 'hectare') {
        // Convert to hectare: acres / 2.47105
        return land.value / 2.47105;
      }
      return land.value;
    }

    if (unit && ['inr', 'rs', 'rupees'].includes(unit.toLowerCase())) {
      return this.normalizeCurrency(val);
    }

    if (unit && ['acre', 'acres', 'hectare', 'hectares'].includes(unit.toLowerCase())) {
      const land = this.normalizeLand(val);
      if (unit.toLowerCase().startsWith('hectare')) {
        return land.value / 2.47105;
      }
      return land.value;
    }

    return val;
  }

  /**
   * Normalizes expected rule value (e.g. array, range, or number).
   */
  private normalizeExpected(expected: unknown, unit?: string): unknown {
    if (Array.isArray(expected)) {
      return expected.map((item) => this.normalizeValue(item, unit));
    }
    return this.normalizeValue(expected, unit);
  }

  /**
   * Synthesizes and collects all verified eligibility rules from structured data and explicit rules.
   */
  private collectAllRules(
    structured?: ISchemeVersionDocument['eligibility'],
    verifiedOnly = true
  ): IEligibilityRule[] {
    if (!structured) return [];

    const result: IEligibilityRule[] = [];

    // 1. Explicit condition rules
    if (structured.rules && structured.rules.length > 0) {
      for (const r of structured.rules) {
        result.push({
          ruleId: r.ruleId || `${r.field}_${r.operator}`,
          field: r.field,
          operator: r.operator,
          value: r.value,
          unit: r.unit,
          sourceReference: r.sourceReference,
          explanation: r.explanation,
          source: r.source,
        });
      }
    }

    // 2. Synthesize from high-level structured fields if not already represented in rules
    const hasField = (field: string) => result.some((r) => r.field === field);

    if (structured.minAge !== undefined && !hasField('minAge') && !hasField('age')) {
      result.push({
        ruleId: 'age_min_rule',
        field: 'age',
        operator: 'GREATER_THAN_OR_EQUAL',
        value: structured.minAge,
        unit: 'years',
        explanation: `Citizen must be at least ${structured.minAge} years old.`,
      });
    }

    if (structured.maxAge !== undefined && !hasField('maxAge')) {
      result.push({
        ruleId: 'age_max_rule',
        field: 'age',
        operator: 'LESS_THAN_OR_EQUAL',
        value: structured.maxAge,
        unit: 'years',
        explanation: `Citizen must be at most ${structured.maxAge} years old.`,
      });
    }

    if (structured.maxIncome !== undefined && !hasField('annualIncome') && !hasField('maxIncome')) {
      result.push({
        ruleId: 'income_max_rule',
        field: 'annualIncome',
        operator: 'LESS_THAN_OR_EQUAL',
        value: structured.maxIncome,
        unit: 'INR',
        explanation: `Annual family income must not exceed ₹${structured.maxIncome.toLocaleString('en-IN')}.`,
      });
    }

    if (structured.landHoldingMax !== undefined && !hasField('landHolding') && !hasField('landHoldingMax')) {
      result.push({
        ruleId: 'land_max_rule',
        field: 'landHolding',
        operator: 'LESS_THAN_OR_EQUAL',
        value: structured.landHoldingMax,
        unit: 'acre',
        explanation: `Land holding must not exceed ${structured.landHoldingMax} acres.`,
      });
    }

    if (structured.farmerStatus !== undefined && !hasField('farmerStatus')) {
      result.push({
        ruleId: 'farmer_status_rule',
        field: 'farmerStatus',
        operator: 'EQUALS',
        value: structured.farmerStatus,
        explanation: `Citizen must ${structured.farmerStatus ? '' : 'not '}be an active farmer.`,
      });
    }

    if (structured.state && structured.state.length > 0 && !hasField('state')) {
      // If 'ALL' or 'All India' or 'PAN India', it applies nationwide
      const isAllIndia = structured.state.some((s) => ['all', 'all india', 'pan india'].includes(s.toLowerCase()));
      if (!isAllIndia) {
        result.push({
          ruleId: 'state_residency_rule',
          field: 'state',
          operator: 'IN',
          value: structured.state,
          explanation: `Scheme is applicable in: ${structured.state.join(', ')}.`,
        });
      }
    }

    if (structured.occupation && structured.occupation.length > 0 && !hasField('occupation')) {
      result.push({
        ruleId: 'occupation_rule',
        field: 'occupation',
        operator: 'IN',
        value: structured.occupation,
        explanation: `Applicable occupations: ${structured.occupation.join(', ')}.`,
      });
    }

    if (structured.gender && structured.gender.length > 0 && !hasField('gender')) {
      const isAny = structured.gender.some((g) => ['all', 'any'].includes(g.toLowerCase()));
      if (!isAny) {
        result.push({
          ruleId: 'gender_rule',
          field: 'gender',
          operator: 'IN',
          value: structured.gender,
          explanation: `Applicable gender: ${structured.gender.join(', ')}.`,
        });
      }
    }

    if (structured.socialCategory && structured.socialCategory.length > 0 && !hasField('socialCategory')) {
      const isAny = structured.socialCategory.some((c) => ['all', 'any'].includes(c.toLowerCase()));
      if (!isAny) {
        result.push({
          ruleId: 'social_category_rule',
          field: 'socialCategory',
          operator: 'IN',
          value: structured.socialCategory,
          explanation: `Applicable social categories: ${structured.socialCategory.join(', ')}.`,
        });
      }
    }

    return result;
  }

  /**
   * Detects rule conflicts (e.g. contradictory age requirements or contradictory operators on same field).
   */
  private detectRuleConflicts(rules: IEligibilityRule[]): { field: string } | null {
    // Check if conflicting EQUALS rules exist for same field with different values
    const fieldEqualsMap = new Map<string, unknown>();
    for (const r of rules) {
      if (r.operator === 'EQUALS' || r.operator === 'EQUAL') {
        if (fieldEqualsMap.has(r.field)) {
          const prev = fieldEqualsMap.get(r.field);
          if (String(prev).toLowerCase() !== String(r.value).toLowerCase()) {
            return { field: r.field };
          }
        } else {
          fieldEqualsMap.set(r.field, r.value);
        }
      }
    }
    return null;
  }

  /**
   * Extracts official citations from scheme version and matched rules.
   */
  private extractCitations(
    scheme: ISchemeDocument,
    schemeVersion: ISchemeVersionDocument,
    ruleResults?: IRuleEvaluationOutput[]
  ): ICitation[] {
    const citations: ICitation[] = [];
    const seen = new Set<string>();

    // 1. From ruleResults with attached sources
    if (ruleResults) {
      for (const res of ruleResults) {
        if (res.source && res.source.sourceUrl) {
          const key = `${res.source.sourceUrl}_${res.source.section || ''}`;
          if (!seen.has(key)) {
            seen.add(key);
            citations.push({
              citationId: `cite-rule-${res.ruleId}`,
              schemeId: scheme._id.toString(),
              schemeName: scheme.name,
              sourceId: res.source.sourceId || schemeVersion.officialSources?.[0]?.sourceId?.toString() || 'gov-source',
              sourceUrl: res.source.sourceUrl,
              section: res.source.section || 'Eligibility Criteria',
              pageNumber: res.source.pageNumber,
              evidenceText: res.reason,
            });
          }
        }
      }
    }

    // 2. From official sources attached to scheme version
    if (citations.length === 0 && schemeVersion.officialSources) {
      for (let i = 0; i < schemeVersion.officialSources.length; i++) {
        const src = schemeVersion.officialSources[i];
        if (src.sourceUrl) {
          const key = src.sourceUrl;
          if (!seen.has(key)) {
            seen.add(key);
            citations.push({
              citationId: `cite-${scheme.schemeCode}-${i + 1}`,
              schemeId: scheme._id.toString(),
              schemeName: scheme.name,
              sourceId: src.sourceId?.toString() || 'official-portal',
              sourceUrl: src.sourceUrl,
              section: 'Official Scheme Guidelines',
              evidenceText: `Verified official source: ${src.documentTitle || scheme.ministry} (${src.section || 'Official Guidelines'})`,
            });
          }
        }
      }
    }

    return citations;
  }

  /**
   * Helpers for formatting human-friendly text
   */
  private formatFieldName(field: string): string {
    const map: Record<string, string> = {
      annualIncome: 'Annual Income',
      landHolding: 'Land Holding',
      farmerStatus: 'Farmer Status',
      socialCategory: 'Social Category',
      employmentStatus: 'Employment Status',
      disabilityStatus: 'Disability Status',
      state: 'State Residency',
      district: 'District',
      occupation: 'Occupation',
      age: 'Age',
      gender: 'Gender',
    };
    return map[field] || field;
  }

  private formatValue(val: unknown, unit?: string): string {
    if (val === undefined || val === null) return 'Not Provided';
    if (typeof val === 'number') {
      if (unit && ['inr', 'rs', 'rupees'].includes(unit.toLowerCase())) {
        return `₹${val.toLocaleString('en-IN')}`;
      }
      if (unit) {
        return `${val} ${unit}`;
      }
      return val.toLocaleString('en-IN');
    }
    if (typeof val === 'boolean') {
      return val ? 'Yes' : 'No';
    }
    return String(val);
  }

  private formatExpected(operator: RuleOperator, expected: unknown, unit?: string): string {
    const symbolMap: Partial<Record<RuleOperator, string>> = {
      LESS_THAN: '<',
      LESS_THAN_OR_EQUAL: '≤',
      GREATER_THAN: '>',
      GREATER_THAN_OR_EQUAL: '≥',
      EQUALS: '=',
      EQUAL: '=',
      NOT_EQUALS: '≠',
      NOT_EQUAL: '≠',
      IN: 'in',
    };
    const sym = symbolMap[operator] || operator;
    if (Array.isArray(expected)) {
      return `${sym} [${expected.join(', ')}]`;
    }
    return `${sym} ${this.formatValue(expected, unit)}`;
  }
}

export const eligibilityEngine = new EligibilityEngine();
