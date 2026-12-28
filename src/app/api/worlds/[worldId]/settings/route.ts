import { updateSettingsRequestSchema } from "@/contracts";
import { apiRoute, readJson } from "@/server/http/api-route";
import { updateSettings } from "@/server/settings/update-world";

export const PATCH = apiRoute<{ worldId: string }>(async (request, { worldId }) =>
  Response.json(
    await updateSettings(worldId, await readJson(request, updateSettingsRequestSchema)),
  ),
);
