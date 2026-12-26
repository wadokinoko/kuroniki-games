import type { FactoryResult, GameBrief, GameGenerator, GameTester, PublishAdapter } from "./types.js";
import { runFactory } from "./pipeline.js";

export type FactoryJob = { id: string; brief: GameBrief };
export interface JobStore {
  claimNext(): Promise<FactoryJob | null>;
  complete(id: string, result: FactoryResult | { status: "published"; id: string; url: string }): Promise<void>;
  fail(id: string, reason: string): Promise<void>;
}

/** Drains a persistent queue with bounded concurrency; queue capacity is controlled by the store. */
export async function drainFactoryQueue(
  store: JobStore,
  generator: GameGenerator,
  tester: GameTester,
  publisher: PublishAdapter,
  options: { concurrency?: number; maxJobs?: number } = {}
): Promise<{ processed: number; published: number; rejected: number }> {
  const concurrency = Math.max(1, Math.min(4, Math.floor(options.concurrency ?? 1)));
  const maxJobs = Math.max(1, Math.floor(options.maxJobs ?? 100));
  let claimed = 0, processed = 0, published = 0, rejected = 0;
  const worker = async () => {
    while (true) {
      if (claimed >= maxJobs) return;
      claimed++;
      const job = await store.claimNext();
      if (!job) return;
      processed++;
      try {
        const result = await runFactory(job.brief, generator, tester);
        if (result.status === "rejected") {
          rejected++;
          await store.complete(job.id, result);
          continue;
        }
        const publication = await publisher.publish(result.game, result.report);
        published++;
        await store.complete(job.id, { status: "published", id: publication.id, url: publication.url });
      } catch (error) {
        await store.fail(job.id, error instanceof Error ? error.message : "unknown-job-error");
      }
    }
  };
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return { processed, published, rejected };
}
