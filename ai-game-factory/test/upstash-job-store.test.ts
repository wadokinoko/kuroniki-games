import { describe, expect, it, vi, afterEach } from "vitest";
import { UpstashJobStore } from "../src/upstash-job-store.js";

describe("UpstashJobStore", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
  it("refuses to run without server-side Redis credentials", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    const store = new UpstashJobStore();
    await expect(store.claimNext()).rejects.toThrow("Upstash Redis is not configured");
  });
});
