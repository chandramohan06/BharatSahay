import { runSafePhase2Ingestion, getDefaultStagingUri } from './safeIngest';
import { phase2VerifiedSources } from './data/sources';
import { pilotSchemesBatch } from './data/batch00_pilot';
import { agricultureBatch } from './data/batch01_agriculture';
import { agriculturePart2Batch } from './data/batch01_agriculture_part2';
import { healthcareBatch } from './data/batch02_healthcare';
import { Phase2SchemeInput } from './types';

const BATCHES: Record<string, Phase2SchemeInput[]> = {
  pilot: pilotSchemesBatch,
  agriculture: [...agricultureBatch, ...agriculturePart2Batch],
  healthcare: healthcareBatch,
};

async function main() {
  const args = process.argv.slice(2);
  const batchArg = args.find((a) => a.startsWith('--batch='))?.split('=')[1] || 'pilot';
  const uriArg = args.find((a) => a.startsWith('--uri='))?.split('=')[1];
  const apply = args.includes('--apply');
  const confirmProduction = args.includes('--confirm-production');

  let selectedSchemes: Phase2SchemeInput[] = [];
  if (batchArg === 'all') {
    selectedSchemes = Object.values(BATCHES).flat();
  } else if (BATCHES[batchArg]) {
    selectedSchemes = BATCHES[batchArg];
  } else {
    console.error(`Unknown batch '${batchArg}'. Available: ${Object.keys(BATCHES).join(', ')}, all`);
    process.exit(1);
  }

  const targetUri = uriArg || getDefaultStagingUri();
  const dryRun = !apply;

  const report = await runSafePhase2Ingestion(phase2VerifiedSources, selectedSchemes, {
    targetUri,
    dryRun,
    confirmProduction,
    batchLabel: batchArg,
  });

  console.log('\n============================================================');
  console.log(`PHASE 2 INGESTION REPORT [${report.batchLabel.toUpperCase()}]`);
  console.log('============================================================');
  console.log(`Mode:                    ${report.dryRun ? 'DRY RUN (No DB Writes)' : 'APPLIED TO DATABASE'}`);
  console.log(`Target Host:             ${report.targetHost}`);
  console.log(`Target Database:         ${report.targetDatabase} (Atlas=${report.isAtlas})`);
  console.log(`Existing Counts:         Users=${report.existingCounts.users}, Schemes=${report.existingCounts.schemes}, Versions=${report.existingCounts.versions}, Sources=${report.existingCounts.sources}`);
  console.log(`Candidates Validated:    ${report.validation.stats.totalCandidates}`);
  console.log(`Validation Passed:       ${report.validation.passed}`);
  console.log(`Validation Errors:       ${report.validation.errors.length}`);
  console.log(`Validation Warnings:     ${report.validation.warnings.length}`);
  console.log(`Sources Created/Skipped: ${report.results.sourcesCreated} / ${report.results.sourcesSkipped}`);
  console.log(`Schemes Created/Skipped: ${report.results.schemesCreated} / ${report.results.schemesSkippedDuplicate}`);
  console.log(`Versions Created/Failed: ${report.results.versionsCreated} / ${report.results.failedCount}`);
  if (report.finalCounts) {
    console.log(`Final Counts:            Users=${report.finalCounts.users}, Schemes=${report.finalCounts.schemes}, Published=${report.finalCounts.publishedSchemes}, Versions=${report.finalCounts.versions}, Sources=${report.finalCounts.sources}`);
  }
  console.log('============================================================\n');

  if (report.validation.errors.length > 0) {
    console.error('VALIDATION ERRORS:');
    for (const err of report.validation.errors) {
      console.error(`  - [${err.schemeCode}] ${err.rule}: ${err.message}`);
    }
    process.exit(1);
  }

  if (report.validation.warnings.length > 0) {
    console.warn('VALIDATION WARNINGS:');
    for (const warn of report.validation.warnings) {
      console.warn(`  - [${warn.schemeCode}] ${warn.rule}: ${warn.message}`);
    }
  }
}

main().catch((err) => {
  console.error('Ingestion execution error:', err);
  process.exit(1);
});
