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
    const script = "if redis.call('SET', KEYS[1], ARGV[1], 'NX', 'EX', ARGV[2]) then redis.call('RPUSH', KEYS[2], ARGV[3]); return 1 else return 0 end";
    const created = await this.command<number>("EVAL", script, 2, this.prefix + ":job:" + job.id, this.prefix + ":pending", JSON.stringify({ ...job, status: "queued", createdAt: Date.now() }), 2592000, job.id);
    if (created !== 1) throw new Error("duplicate-factory-job-id");
  }

  async claimNext(): Promise<FactoryJob | null> {
    const script = "local id=redis.call('LPOP',KEYS[1]); if not id then return nil end; local raw=redis.call('GET',KEYS[2]..id); if not raw then return nil end; local job=cjson.decode(raw); job.status='processing'; job.startedAt=tonumber(ARGV[1]); local encoded=cjson.encode(job); redis.call('SET',KEYS[2]..id,encoded,'EX',ARGV[2]); return {id,encoded}";
    const result = await this.command<[string, string] | null>("EVAL", script, 2, this.prefix + ":pending", this.prefix + ":job:", Date.now(), 2592000);
    if (!result || !result[1]) return null;
    const stored = JSON.parse(result[1]) as FactoryJob;
    return { id: result[0], brief: stored.brief };
  }

  async complete(id: string, result: FactoryResult | { status: "published"; id: string; url: string }): Promise<void> {
    await this.command("SET", this.prefix + ":job:" + id, JSON.stringify({ status: "complete", result, completedAt: Date.now() }), "EX", 7776000);
  }

  async fail(id: string, reason: string): Promise<void> {
    await this.command("SET", this.prefix + ":job:" + id, JSON.stringify({ status: "failed", reason: reason.slice(0, 1000), failedAt: Date.now() }), "EX", 7776000);
  }
}
