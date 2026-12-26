declare module "@vercel/node" {
  export interface VercelRequest {
    method?: string;
    headers: Record<string, string | string[] | undefined>;
    body?: any;
  }

  export interface VercelResponse {
    status(code: number): VercelResponse;
    json(body: unknown): VercelResponse;
  }
}
