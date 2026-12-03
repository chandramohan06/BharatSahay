import { Phase2SchemeInput, Phase2SourceInput } from './types';
import { SchemeLevel, SchemeActivityStatus, VerificationStatus } from '@bharatsahay/shared';

// Trusted official government and statutory institutional domains
const TRUSTED_GOV_DOMAINS = [
  '.gov.in',
  '.nic.in',
  '.ac.in',
  '.res.in',
  '.org.in',
  'mudra.org.in',
  'standupmitra.in',
  'npscra.nsdl.co.in',
  'aicte-india.org',
  'maandhan.in',
  'nddb.coop',
  'nabard.org',
  'sidbi.in',
  'nsdcindia.org',
  'ugc.gov.in',
  'rbi.org.in',
  'pmfby.gov.in',
  'myscheme.gov.in',
  'india.gov.in',
  'jansamarth.in',
  'udyamimitra.in',
  'enam.gov.in',
  'eshram.gov.in',
  'pmjay.gov.in',
  'abdm.gov.in',
  'indiapost.gov.in',
  'kviconline.gov.in',
  'apna.csc.gov.in',
  'ncdc.in',
  'iffco.in',
  'nikshay.in',
  'jansuraksha.in',
  'jaivikkheti.in',
  'cgtmse.in',
  'pmcaresforchildren.in',
  'nhb.org.in',
  'cgmsc.gov.in',
  'tn.gov.in',
  'kerala.gov.in',
  'maharashtra.gov.in',
  'rajasthan.gov.in',
  'karnataka.gov.in',
  'odisha.gov.in',
  'mp.gov.in',
  'wb.gov.in',
  'gujarat.gov.in',
  'telangana.gov.in',
  'ap.gov.in',
  'haryanabuild.gov.in',
  'assam.gov.in',
  'jharkhand.gov.in',
  'cgstate.gov.in',
  'uk.gov.in',
  'hp.gov.in',
  'punjab.gov.in',
  'goa.gov.in',
  'tripura.gov.in',
  'sikkim.gov.in',
  'nagaland.gov.in',
  'manipur.gov.in',
  'meghalaya.gov.in',
  'mizoram.gov.in',
  'arunachalpradesh.gov.in',
  'jk.gov.in',
  'delhi.gov.in',
  'ladakh.gov.in',
  'py.gov.in',
  'chandigarh.gov.in',
];

const BLOCKED_AGGREGATOR_DOMAINS = [
  'sarkariyojana',
  'pmmodiyojana',
  'yojanaai',
  'blogspot',
  'wordpress',
  'medium.com',
  'youtube.com',
  'facebook.com',
  'twitter.com',
  'instagram.com',
  'wikipedia.org',
  'quora.com',
  'cleartax',
  'bankbazaar',
  'paisabazaar',
  'groww.in',
  'jagranjosh',
  'testbook',
  'byjus',
  'adda247',
  'geeksforgeeks',
];

export interface DatasetQualityIssue {
  schemeCode: string;
  rule: string;
  severity: 'ERROR' | 'WARNING';
  message: string;
}

export function isOfficialGovUrl(rawUrl: string): { valid: boolean; reason?: string } {
  if (!rawUrl || !rawUrl.startsWith('https://')) {
    return { valid: false, reason: 'URL must use HTTPS protocol' };
  }
  let hostname = '';
  try {
    hostname = new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return { valid: false, reason: 'Malformed URL' };
  }

  for (const blocked of BLOCKED_AGGREGATOR_DOMAINS) {
    if (hostname.includes(blocked)) {
      return { valid: false, reason: `Blocked aggregator/blog domain: ${hostname}` };
    }
  }

  const matchesTrusted = TRUSTED_GOV_DOMAINS.some(
    (suffix) => hostname === suffix.replace(/^\./, '') || hostname.endsWith(suffix)
  );
  if (!matchesTrusted) {
    return { valid: false, reason: `Domain '${hostname}' is not an approved .gov.in / .nic.in / statutory portal` };
  }

  return { valid: true };
}

function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9]/g, '');
}

const STOP_WORDS = new Set([
  'yojana',
  'scheme',
  'mission',
  'national',
  'pradhan',
  'mantri',
  'pm',
  'india',
  'indian',
  'for',
  'and',
  'of',
  'the',
  'in',
  'on',
  'to',
  'under',
  'programme',
  'program',
  'development',
  'welfare',
  'support',
  'assistance',
  'fund',
  'portal',
]);

function extractKeyTokens(name: string): Set<string> {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  return new Set(cleaned);
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

const DEVANAGARI_REGEX = /[\u0900-\u097F]/;

export function validatePhase2Dataset(
  sources: Phase2SourceInput[],
  schemes: Phase2SchemeInput[],
  existingSchemeCodes: Set<string> = new Set(),
  existingSchemeNames: Set<string> = new Set()
): {
  passed: boolean;
  errors: DatasetQualityIssue[];
  warnings: DatasetQualityIssue[];
  stats: {
    totalCandidates: number;
    duplicatesWithExisting: number;
    internalDuplicates: number;
    verifiedActiveCount: number;
    sectorBreakdown: Record<string, number>;
  };
} {
  const errors: DatasetQualityIssue[] = [];
  const warnings: DatasetQualityIssue[] = [];

  const sourceMap = new Map<string, Phase2SourceInput>();
  for (const src of sources) {
    if (sourceMap.has(src.sourceId)) {
      errors.push({
        schemeCode: src.sourceId,
        rule: 'DUPLICATE_SOURCE_ID',
        severity: 'ERROR',
        message: `Duplicate sourceId '${src.sourceId}' in source list`,
      });
    }
    const urlCheck = isOfficialGovUrl(src.officialUrl);
    if (!urlCheck.valid) {
      errors.push({
        schemeCode: src.sourceId,
        rule: 'UNVERIFIED_SOURCE_URL',
        severity: 'ERROR',
        message: `Source '${src.sourceId}' rejected: ${urlCheck.reason}`,
      });
    }
    sourceMap.set(src.sourceId, src);
  }

  const seenCodes = new Set<string>();
  const seenNormalizedNames = new Set<string>();
  const seenTokenSets: Array<{ schemeCode: string; name: string; tokens: Set<string> }> = [];
  const seenIntros = new Set<string>();
  const sectorBreakdown: Record<string, number> = {};

  let duplicatesWithExisting = 0;
  let internalDuplicates = 0;
  let verifiedActiveCount = 0;

  for (const scheme of schemes) {
    sectorBreakdown[scheme.sectorBucket] = (sectorBreakdown[scheme.sectorBucket] || 0) + 1;

    // 1. Code uniqueness & collision checks
    if (seenCodes.has(scheme.schemeCode)) {
      internalDuplicates++;
      errors.push({
        schemeCode: scheme.schemeCode,
        rule: 'DUPLICATE_SCHEME_CODE_IN_DATASET',
        severity: 'ERROR',
        message: `Duplicate schemeCode '${scheme.schemeCode}' inside candidate dataset`,
      });
    }
    seenCodes.add(scheme.schemeCode);

    if (existingSchemeCodes.has(scheme.schemeCode)) {
      duplicatesWithExisting++;
      warnings.push({
        schemeCode: scheme.schemeCode,
        rule: 'EXISTING_SCHEME_OVERLAP',
        severity: 'WARNING',
        message: `Scheme '${scheme.schemeCode}' already exists in database and will be skipped safely`,
      });
    }

    const normName = normalizeName(scheme.name);
    if (seenNormalizedNames.has(normName)) {
      internalDuplicates++;
      errors.push({
        schemeCode: scheme.schemeCode,
        rule: 'DUPLICATE_SCHEME_NAME_CROSS_CATEGORY',
        severity: 'ERROR',
        message: `Duplicate scheme name '${scheme.name}' across sectors/states`,
      });
    }
    seenNormalizedNames.add(normName);

    if (existingSchemeNames.has(normName) && !existingSchemeCodes.has(scheme.schemeCode)) {
      duplicatesWithExisting++;
      errors.push({
        schemeCode: scheme.schemeCode,
        rule: 'NAME_COLLISION_WITH_EXISTING_SCHEME',
        severity: 'ERROR',
        message: `Candidate scheme '${scheme.name}' matches an existing production scheme name under a different code`,
      });
    }

    const tokens = extractKeyTokens(scheme.name);
    for (const prev of seenTokenSets) {
      if (tokens.size >= 3 && prev.tokens.size >= 3) {
        const sim = jaccardSimilarity(tokens, prev.tokens);
        if (sim >= 0.78) {
          warnings.push({
            schemeCode: scheme.schemeCode,
            rule: 'POTENTIAL_SEMANTIC_DUPLICATE',
            severity: 'WARNING',
            message: `Title shares high token overlap (${Math.round(sim * 100)}%) with '${prev.schemeCode}' (${prev.name})`,
          });
        }
      }
    }
    seenTokenSets.push({ schemeCode: scheme.schemeCode, name: scheme.name, tokens });

    // 2. Source verification checks
    const urlCheck = isOfficialGovUrl(scheme.sourceUrl);
    if (!urlCheck.valid) {
      errors.push({
        schemeCode: scheme.schemeCode,
        rule: 'INVALID_OFFICIAL_URL',
        severity: 'ERROR',
        message: `Invalid scheme official URL '${scheme.sourceUrl}': ${urlCheck.reason}`,
      });
    }
    if (!sourceMap.has(scheme.sourceId)) {
      errors.push({
        schemeCode: scheme.schemeCode,
        rule: 'MISSING_SOURCE_RECORD',
        severity: 'ERROR',
        message: `References unknown sourceId '${scheme.sourceId}'`,
      });
    }
    if (scheme.verificationStatus !== VerificationStatus.VERIFIED) {
      errors.push({
        schemeCode: scheme.schemeCode,
        rule: 'UNVERIFIED_SCHEME_STATUS',
        severity: 'ERROR',
        message: `Scheme is not marked VERIFIED (status: ${scheme.verificationStatus})`,
      });
    }
    if (scheme.schemeActivityStatus !== SchemeActivityStatus.ACTIVE) {
      warnings.push({
        schemeCode: scheme.schemeCode,
        rule: 'INACTIVE_SCHEME_STATUS',
        severity: 'WARNING',
        message: `Scheme activity status is '${scheme.schemeActivityStatus}' (will not count toward 300 active target)`,
      });
    } else {
      verifiedActiveCount++;
    }

    // 3. State applicability check
    if (scheme.level === SchemeLevel.STATE && (!scheme.state || scheme.state.trim().length < 2)) {
      errors.push({
        schemeCode: scheme.schemeCode,
        rule: 'MISSING_STATE_APPLICABILITY',
        severity: 'ERROR',
        message: `STATE level scheme missing explicit 'state' applicability`,
      });
    }

    // 4. All 8 Mandatory Content Sections Check
    if (!scheme.description || scheme.description.trim().length < 80) {
      errors.push({
        schemeCode: scheme.schemeCode,
        rule: 'THIN_DESCRIPTION',
        severity: 'ERROR',
        message: `Scheme description is too short (< 80 chars)`,
      });
    }

    if (!scheme.details || !scheme.details.introduction || scheme.details.introduction.trim().length < 60) {
      errors.push({
        schemeCode: scheme.schemeCode,
        rule: 'MISSING_SECTION_1_DETAILS',
        severity: 'ERROR',
        message: `Section 1 (Details) introduction missing or too brief`,
      });
    } else {
      const introKey = scheme.details.introduction.trim().slice(0, 100).toLowerCase();
      if (seenIntros.has(introKey)) {
        errors.push({
          schemeCode: scheme.schemeCode,
          rule: 'GENERIC_DUPLICATE_CONTENT',
          severity: 'ERROR',
          message: `Section 1 introduction appears copied/identical to another scheme`,
        });
      }
      seenIntros.add(introKey);
    }

    if (!scheme.details?.objectives || scheme.details.objectives.length < 2) {
      errors.push({
        schemeCode: scheme.schemeCode,
        rule: 'MISSING_OBJECTIVES',
        severity: 'ERROR',
        message: `Section 1 (Details) requires at least 2 distinct objectives`,
      });
    }

    if (!scheme.benefits || scheme.benefits.length === 0) {
      errors.push({
        schemeCode: scheme.schemeCode,
        rule: 'MISSING_SECTION_2_BENEFITS',
        severity: 'ERROR',
        message: `Section 2 (Benefits) must contain at least one structured benefit item`,
      });
    }

    if (!scheme.eligibilityConditions || scheme.eligibilityConditions.length < 2) {
      errors.push({
        schemeCode: scheme.schemeCode,
        rule: 'MISSING_SECTION_3_ELIGIBILITY',
        severity: 'ERROR',
        message: `Section 3 (Eligibility) must explain at least 2 distinct eligibility conditions`,
      });
    }

    if (!scheme.applicationProcess || scheme.applicationProcess.length < 3) {
      errors.push({
        schemeCode: scheme.schemeCode,
        rule: 'MISSING_SECTION_4_APPLICATION',
        severity: 'ERROR',
        message: `Section 4 (Application Process) must provide at least 3 numbered steps`,
      });
    }

    if (!scheme.requiredDocuments || scheme.requiredDocuments.length < 2) {
      errors.push({
        schemeCode: scheme.schemeCode,
        rule: 'MISSING_SECTION_5_DOCUMENTS',
        severity: 'ERROR',
        message: `Section 5 (Documents Required) must list at least 2 documents`,
      });
    }

    if (!scheme.faqs || scheme.faqs.length < 3) {
      errors.push({
        schemeCode: scheme.schemeCode,
        rule: 'MISSING_SECTION_6_FAQS',
        severity: 'ERROR',
        message: `Section 6 (FAQs) must include at least 3 scheme-specific Q&A entries`,
      });
    }

    // 5. Bilingual Hindi Translation Completeness
    const hi = scheme.translations?.hi;
    if (
      !hi ||
      !hi.name ||
      !DEVANAGARI_REGEX.test(hi.name) ||
      !hi.description ||
      !DEVANAGARI_REGEX.test(hi.description) ||
      !hi.benefitSummary ||
      !DEVANAGARI_REGEX.test(hi.benefitSummary)
    ) {
      errors.push({
        schemeCode: scheme.schemeCode,
        rule: 'INCOMPLETE_HINDI_TRANSLATION',
        severity: 'ERROR',
        message: `Incomplete or non-Devanagari Hindi translation fields (name, description, benefitSummary)`,
      });
    }
  }

  return {
    passed: errors.length === 0,
    errors,
    warnings,
    stats: {
      totalCandidates: schemes.length,
      duplicatesWithExisting,
      internalDuplicates,
      verifiedActiveCount,
      sectorBreakdown,
    },
  };
}
