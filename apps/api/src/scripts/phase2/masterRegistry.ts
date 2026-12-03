import { Phase2SchemeInput } from './types';
import { pilotSchemesBatch } from './data/batch00_pilot';
import { agricultureBatch } from './data/batch01_agriculture';
import { agriculturePart2Batch } from './data/batch01_agriculture_part2';
import { healthcareBatch } from './data/batch02_healthcare';

export interface RegistryEntry {
  schemeCode: string;
  canonicalName: string;
  sectorBucket: string;
  ministry: string;
  officialUrl: string;
  origin: 'EXISTING_BASELINE' | 'PHASE2_PILOT' | 'PHASE2_EXPANSION';
  countsTowardTarget: boolean;
  notes?: string;
}

export interface DuplicateResolutionRecord {
  candidateCode: string;
  candidateName: string;
  canonicalCode: string;
  reason: string;
}

/**
 * Existing 16 records present in local dev / staging baseline prior to Phase 2.
 * Preserved untouched in DB; SCHEME_E2E_1790260368725 is excluded from the 300-scheme citizen target.
 */
export const BASELINE_SCHEME_REGISTRY: RegistryEntry[] = [
  { schemeCode: 'SCHEME_PM_KISAN', canonicalName: 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)', sectorBucket: 'AGRICULTURE', ministry: 'Ministry of Agriculture and Farmers Welfare', officialUrl: 'https://pmkisan.gov.in', origin: 'EXISTING_BASELINE', countsTowardTarget: true },
  { schemeCode: 'SCHEME_MGNREGA', canonicalName: 'Mahatma Gandhi National Rural Employment Guarantee Act (MGNREGA)', sectorBucket: 'ENTERPRISE_SKILLS', ministry: 'Ministry of Rural Development', officialUrl: 'https://nrega.nic.in', origin: 'EXISTING_BASELINE', countsTowardTarget: true },
  { schemeCode: 'SCHEME_PM_JAY', canonicalName: 'Ayushman Bharat Pradhan Mantri Jan Arogya Yojana (PM-JAY)', sectorBucket: 'HEALTHCARE', ministry: 'Ministry of Health and Family Welfare', officialUrl: 'https://pmjay.gov.in', origin: 'EXISTING_BASELINE', countsTowardTarget: true },
  { schemeCode: 'SCHEME_PM_MUDRA', canonicalName: 'Pradhan Mantri MUDRA Yojana (PMMY)', sectorBucket: 'ENTERPRISE_SKILLS', ministry: 'Ministry of Finance', officialUrl: 'https://www.mudra.org.in', origin: 'EXISTING_BASELINE', countsTowardTarget: true },
  { schemeCode: 'SCHEME_SUKANYA_SAMRIDDHI', canonicalName: 'Sukanya Samriddhi Yojana (SSY)', sectorBucket: 'WOMEN_CHILD', ministry: 'Ministry of Finance', officialUrl: 'https://www.indiapost.gov.in', origin: 'EXISTING_BASELINE', countsTowardTarget: true },
  { schemeCode: 'SCHEME_ATAL_PENSION', canonicalName: 'Atal Pension Yojana (APY)', sectorBucket: 'SOCIAL_SECURITY', ministry: 'Ministry of Finance', officialUrl: 'https://npscra.nsdl.co.in', origin: 'EXISTING_BASELINE', countsTowardTarget: true },
  { schemeCode: 'SCHEME_PMAY_URBAN', canonicalName: 'Pradhan Mantri Awas Yojana - Urban (PMAY-U)', sectorBucket: 'HOUSING_UTILITIES', ministry: 'Ministry of Housing and Urban Affairs', officialUrl: 'https://pmay-urban.gov.in', origin: 'EXISTING_BASELINE', countsTowardTarget: true },
  { schemeCode: 'SCHEME_PM_SVANIDHI', canonicalName: 'PM Street Vendor\'s AtmaNirbhar Nidhi (PM SVANidhi)', sectorBucket: 'ENTERPRISE_SKILLS', ministry: 'Ministry of Housing and Urban Affairs', officialUrl: 'https://pmsvanidhi.mohua.gov.in', origin: 'EXISTING_BASELINE', countsTowardTarget: true },
  { schemeCode: 'SCHEME_IGNOAPS', canonicalName: 'Indira Gandhi National Old Age Pension Scheme (IGNOAPS)', sectorBucket: 'SOCIAL_SECURITY', ministry: 'Ministry of Rural Development', officialUrl: 'https://nsap.dord.gov.in', origin: 'EXISTING_BASELINE', countsTowardTarget: true },
  { schemeCode: 'SCHEME_PM_POSHAN', canonicalName: 'Pradhan Mantri Poshan Shakti Nirman (PM POSHAN)', sectorBucket: 'EDUCATION', ministry: 'Ministry of Education', officialUrl: 'https://pmposhan.education.gov.in', origin: 'EXISTING_BASELINE', countsTowardTarget: true },
  { schemeCode: 'SCHEME_STANDUP_INDIA', canonicalName: 'Stand Up India Scheme', sectorBucket: 'ENTERPRISE_SKILLS', ministry: 'Ministry of Finance', officialUrl: 'https://www.standupmitra.in', origin: 'EXISTING_BASELINE', countsTowardTarget: true },
  { schemeCode: 'SCHEME_PM_VISHWAKARMA', canonicalName: 'PM Vishwakarma Scheme', sectorBucket: 'ENTERPRISE_SKILLS', ministry: 'Ministry of Micro, Small and Medium Enterprises', officialUrl: 'https://pmvishwakarma.gov.in', origin: 'EXISTING_BASELINE', countsTowardTarget: true },
  { schemeCode: 'SCHEME_PMEGP', canonicalName: 'Prime Minister Employment Generation Programme (PMEGP)', sectorBucket: 'ENTERPRISE_SKILLS', ministry: 'Ministry of Micro, Small and Medium Enterprises', officialUrl: 'https://www.kviconline.gov.in/pmegpeportal', origin: 'EXISTING_BASELINE', countsTowardTarget: true },
  { schemeCode: 'SCHEME_PM_KMY', canonicalName: 'Pradhan Mantri Kisan Maandhan Yojana (PM-KMY)', sectorBucket: 'AGRICULTURE', ministry: 'Ministry of Agriculture and Farmers Welfare', officialUrl: 'https://maandhan.in', origin: 'EXISTING_BASELINE', countsTowardTarget: true },
  { schemeCode: 'SCHEME_PMMVY', canonicalName: 'Pradhan Mantri Matru Vandana Yojana (PMMVY)', sectorBucket: 'WOMEN_CHILD', ministry: 'Ministry of Women and Child Development', officialUrl: 'https://wcd.gov.in', origin: 'EXISTING_BASELINE', countsTowardTarget: true },
  { schemeCode: 'SCHEME_E2E_1790260368725', canonicalName: 'Pradhan Mantri E2E Sahay Yojana', sectorBucket: 'OTHER', ministry: 'Ministry of Social Justice', officialUrl: 'https://socialjustice.gov.in', origin: 'EXISTING_BASELINE', countsTowardTarget: false, notes: 'Synthetic automated test record preserved untouched; excluded from target count.' },
];

/**
 * Functional overlaps and sub-components detected during Phase 2 pre-batch quality gate review and pruned.
 */
export const PRUNED_DUPLICATE_RECORDS: DuplicateResolutionRecord[] = [
  {
    candidateCode: 'SCHEME_KCC_FISHERIES',
    candidateName: 'Kisan Credit Card (KCC) for Fisheries and Aquaculture Farmers',
    canonicalCode: 'SCHEME_KCC',
    reason: 'Functional extension already documented inside canonical SCHEME_KCC (Pilot batch).',
  },
  {
    candidateCode: 'SCHEME_KCC_ANIMAL_HUSBANDRY',
    candidateName: 'Kisan Credit Card (KCC) for Dairy & Animal Husbandry Farmers',
    canonicalCode: 'SCHEME_KCC',
    reason: 'Functional extension already documented inside canonical SCHEME_KCC (Pilot batch).',
  },
  {
    candidateCode: 'SCHEME_MISS_SUBVENTION',
    candidateName: 'Modified Interest Subvention Scheme (MISS) for Short-Term Crop Loans',
    canonicalCode: 'SCHEME_KCC',
    reason: 'Underlying 1.5% + 3% PRI interest subvention mechanism of SCHEME_KCC already detailed inside canonical SCHEME_KCC.',
  },
  {
    candidateCode: 'SCHEME_ISOPOM_NMOOP',
    candidateName: 'National Food Security Mission - Oilseeds (NFSM-Oilseeds)',
    canonicalCode: 'SCHEME_NMEO_OILSEEDS',
    reason: 'Sub-component of NFSM officially subsumed in Oct 2024 by Cabinet-approved NMEO-Oilseeds (replaced cleanly by SCHEME_NMEO_OILSEEDS).',
  },
  {
    candidateCode: 'SCHEME_NLM_LIVESTOCK_INS',
    candidateName: 'National Livestock Mission - Livestock Insurance Scheme (Risk Management)',
    canonicalCode: 'SCHEME_NLM',
    reason: 'Risk Management sub-component inside National Livestock Mission (SCHEME_NLM).',
  },
  {
    candidateCode: 'SCHEME_MIDH_MUSHROOM',
    candidateName: 'Mission for Integrated Development of Horticulture - Makhana & Mushroom Expansion',
    canonicalCode: 'SCHEME_MIDH',
    reason: 'Cost-norm activity sub-component already covered directly under SCHEME_MIDH.',
  },
  {
    candidateCode: 'SCHEME_E_SAMRIDHI_PULSES',
    candidateName: 'National Mission on Pulses - Tur, Urad & Masur Assured Procurement Guarantee',
    canonicalCode: 'SCHEME_PM_AASHA',
    reason: '100% procurement of Tur/Urad/Masur via NAFED e-Samridhi is the Price Support Scheme (PSS) component of canonical SCHEME_PM_AASHA.',
  },
];

export function buildPhase2MasterRegistry(): {
  entries: RegistryEntry[];
  codeSet: Set<string>;
  countsTowardTargetTotal: number;
  bySector: Record<string, number>;
} {
  const batches: Array<{ origin: RegistryEntry['origin']; list: Phase2SchemeInput[] }> = [
    { origin: 'PHASE2_PILOT', list: pilotSchemesBatch },
    { origin: 'PHASE2_EXPANSION', list: [...agricultureBatch, ...agriculturePart2Batch, ...healthcareBatch] },
  ];

  const entries: RegistryEntry[] = [...BASELINE_SCHEME_REGISTRY];
  const codeSet = new Set<string>(entries.map((e) => e.schemeCode));

  for (const b of batches) {
    for (const sch of b.list) {
      if (codeSet.has(sch.schemeCode)) {
        throw new Error(`MASTER REGISTRY COLLISION: Duplicate schemeCode '${sch.schemeCode}' detected in ${b.origin}`);
      }
      codeSet.add(sch.schemeCode);
      entries.push({
        schemeCode: sch.schemeCode,
        canonicalName: sch.name,
        sectorBucket: sch.sectorBucket,
        ministry: sch.ministry,
        officialUrl: sch.sourceUrl,
        origin: b.origin,
        countsTowardTarget: sch.schemeActivityStatus === 'ACTIVE',
      });
    }
  }

  const bySector: Record<string, number> = {};
  let countsTowardTargetTotal = 0;
  for (const e of entries) {
    if (e.countsTowardTarget) {
      countsTowardTargetTotal++;
      bySector[e.sectorBucket] = (bySector[e.sectorBucket] || 0) + 1;
    }
  }

  return { entries, codeSet, countsTowardTargetTotal, bySector };
}

if (require.main === module) {
  const reg = buildPhase2MasterRegistry();
  console.log('Master Registry Total Entries:', reg.entries.length);
  console.log('Verified Genuine Counting Toward 300 Target:', reg.countsTowardTargetTotal);
  console.log('Excluded Pruned Duplicates Recorded:', PRUNED_DUPLICATE_RECORDS.length);
  console.log('Sector Breakdown:', reg.bySector);
}
