import { apiPaths, scenePageSchema, type ScenePage } from "@/contracts";

export async function loadEarlierScenes(
  worldId: string,
  beforeTurnNumber: number,
): Promise<ScenePage> {
  const url = `${apiPaths.scenes(worldId)}?before=${beforeTurnNumber}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error("Could not load earlier scenes");
  return scenePageSchema.parse(await response.json());
}
