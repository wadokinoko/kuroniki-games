import { VercelGatewayGameGenerator } from "./gateway-provider.js";
import { RemoteBrowserTester } from "./browser-tester.js";
import { drainFactoryQueue } from "./queue.js";
import { UpstashJobStore } from "./upstash-job-store.js";
import { VercelBlobPublishAdapter } from "./vercel-blob-publisher.js";

export async function runFactoryBatch(options: { concurrency?: number; maxJobs?: number } = {}) {
  return drainFactoryQueue(
    new UpstashJobStore(),
    new VercelGatewayGameGenerator(),
    new RemoteBrowserTester(),
    new VercelBlobPublishAdapter(),
    options
  );
}
