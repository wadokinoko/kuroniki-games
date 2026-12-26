export type GameBrief = {
  title: string; genre: string; description: string; controls: string[]; targetPlayMinutes: number;
};
export type GeneratedGame = {
  title: string; description: string; html: string; controls: string[];
};
export type TestReport = {
  passed: boolean; checks: Array<{ name: string; passed: boolean; detail: string }>;
};
export type FactoryResult =
  | { status: "rejected"; reason: string; attempts: number }
  | { status: "ready_for_publish"; game: GeneratedGame; report: TestReport; attempts: number };
export interface GameGenerator {
  generate(brief: GameBrief, repairContext?: string): Promise<GeneratedGame>;
}
export interface GameTester { test(game: GeneratedGame): Promise<TestReport>; }
export interface PublishAdapter {
  publish(game: GeneratedGame, report: TestReport): Promise<{ id: string; url: string }>;
}