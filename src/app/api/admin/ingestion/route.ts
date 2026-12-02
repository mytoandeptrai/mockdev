import type { IIngestionResult } from '@/api/questions/type';
import { requireAdmin } from '@/lib/server/auth';
import { runIngestion } from '@/lib/server/ingestion/run';
import { createApiErrorResponse } from '@/utils/api-error';

/** Crawling plus several LLM calls: far beyond the default serverless time limit. */
export const maxDuration = 300;

/** Re-run the question scraper/generator. Idempotent: questions already in the bank are skipped by title hash. */
export async function POST() {
  try {
    await requireAdmin();

    return Response.json((await runIngestion()) satisfies IIngestionResult);
  } catch (error) {
    return createApiErrorResponse(error, 'Ingestion failed');
  }
}
