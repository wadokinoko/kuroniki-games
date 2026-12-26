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

  it("reclaims expired processing leases atomically before claiming a job", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
    const brief = { title: "Test", genre: "puzzle", description: "A test game", controls: ["Click"], targetPlayMinutes: 2 };
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const command = JSON.parse(String(init?.body)) as unknown[];
      expect(command[0]).toBe("EVAL");
      expect(String(command[1])).toContain("ZRANGEBYSCORE");
      expect(String(command[1])).toContain("ZADD");
      expect(command[2]).toBe(3);
      return new Response(JSON.stringify({ result: ["job-1", JSON.stringify({ id: "job-1", brief, status: "processing" })] }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const job = await new UpstashJobStore().claimNext();
    expect(job).toEqual({ id: "job-1", brief });
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
