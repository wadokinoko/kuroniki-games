import { VercelGatewayGameGenerator } from "./gateway-provider.js";
import { RemoteBrowserTester } from "./browser-tester.js";
import { drainFactoryQueue } from "./queue.js";
import { CloudflareD1JobStore } from "./cloudflare-d1-job-store.js";
import { VercelBlobPublishAdapter } from "./vercel-blob-publisher.js";

export async function runFactoryBatch(options: { concurrency?: number; maxJobs?: number; gatewayToken?: string } = {}) {
  return drainFactoryQueue(
    new CloudflareD1JobStore(),
    new VercelGatewayGameGenerator(undefined, undefined, undefined, options.gatewayToken),
    new RemoteBrowserTester(),
    new VercelBlobPublishAdapter(),
    options
  );
}
