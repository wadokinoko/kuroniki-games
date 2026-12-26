import type { FactoryResult } from "./types.js";
import type { FactoryJob, JobStore } from "./queue.js";

type RedisResult<T> = { result?: T; error?: string };
export class UpstashJobStore implements JobStore {
  private readonly url = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
  private readonly token = process.env.UPSTASH_REDIS_REST_TOKEN;
  private readonly prefix = "kuro:ai-factory:v1";

  private async command<T>(...parts: Array<string | number>): Promise<T> {
    if (!this.url || !this.token) throw new Error("Upstash Redis is not configured");
    const response = await fetch(this.url, {
      method: "POST",
      headers: { Authorization: "Bearer " + this.token, "Content-Type": "application/json" },
      body: JSON.stringify(parts),
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error("queue-redis-http-" + response.status);
    const payload = await response.json() as RedisResult<T>;
    if (payload.error) throw new Error("queue-redis-command-failed");
    return payload.result as T;
  }

  async enqueue(job: FactoryJob): Promise<void> {
    await this.command("SET", this.prefix + ":job:" + job.id, JSON.stringify({ ...job, status: "queued", createdAt: Date.now() }), "EX", 60 * 60 * 24 * 30);
    await this.command("RPUSH", this.prefix + ":pending", job.id);
  }

  async claimNext(): Promise<FactoryJob | null> {
    const id = await this.command<string | null>("LPOP", this.prefix + ":pending");
    if (!id) return null;
    const raw = await this.command<string | null>("GET", this.prefix + ":job:" + id);
    if (!raw) return null;
    const job = JSON.parse(raw) as FactoryJob;
    await this.command("SET", this.prefix + ":job:" + id, JSON.stringify({ ...job, status: "processing", startedAt: Date.now() }), "EX", 60 * 60 * 24 * 30);
    return job;
  }

  async complete(id: string, result: FactoryResult | { status: "published"; id: string; url: string }): Promise<void> {
    await this.command("SET", this.prefix + ":job:" + id, JSON.stringify({ status: "complete", result, completedAt: Date.now() }), "EX", 60 * 60 * 24 * 90);
  }

  async fail(id: string, reason: string): Promise<void> {
    await this.command("SET", this.prefix + ":job:" + id, JSON.stringify({ status: "failed", reason: reason.slice(0, 1000), failedAt: Date.now() }), "EX", 60 * 60 * 24 * 90);
  }
}
