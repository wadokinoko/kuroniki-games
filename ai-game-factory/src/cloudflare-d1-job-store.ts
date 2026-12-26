import type { FactoryResult } from "./types.js";
import type { FactoryJob, JobStore } from "./queue.js";

type QueueResponse = { ok?: boolean; id?: string; status?: string; job?: FactoryJob | null; error?: string };

export class CloudflareD1JobStore implements JobStore {
  private readonly endpoint = process.env.FACTORY_QUEUE_URL?.replace(/\/$/, "");
  private readonly token = process.env.FACTORY_QUEUE_TOKEN;

  private async request<T>(path: string, body: unknown): Promise<T> {
    if (!this.endpoint || !this.token) throw new Error("Cloudflare D1 queue is not configured");
    const response = await fetch(this.endpoint + path, {
      method: "POST",
      headers: { Authorization: "Bearer " + this.token, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error("queue-http-" + response.status);
    return await response.json() as T;
  }

  async enqueue(job: FactoryJob): Promise<void> {
    await this.request<QueueResponse>("/jobs", job);
  }

  async claimNext(): Promise<FactoryJob | null> {
    const response = await this.request<QueueResponse>("/claim", {});
    return response.job ?? null;
  }

  async complete(id: string, result: FactoryResult | { status: "published"; id: string; url: string }): Promise<void> {
    await this.request<QueueResponse>("/complete", { id, result });
  }

  async fail(id: string, reason: string): Promise<void> {
    await this.request<QueueResponse>("/fail", { id, reason });
  }
}
