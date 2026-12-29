import { describe, expect, it, vi } from "vitest";
import { requestDuplicateWorld, requestRenameWorld, WorldActionError } from "./world-actions";

describe("library world actions", () => {
  it("renames through PATCH and returns the saved title", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ title: "Harbor Ledger" }), { status: 200 }),
        ),
    );
    await expect(
      requestRenameWorld("00000000-0000-4000-8000-000000000099", "Harbor Ledger"),
    ).resolves.toBe("Harbor Ledger");
    expect(fetch).toHaveBeenCalledWith(
      "/api/worlds/00000000-0000-4000-8000-000000000099",
      expect.objectContaining({ method: "PATCH" }),
    );
    vi.unstubAllGlobals();
  });

  it("surfaces duplicate title errors from the server", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: {
              code: "invalid_request",
              message: "You already have a world with this title.",
              retryable: false,
            },
          }),
          { status: 400 },
        ),
      ),
    );
    await expect(
      requestRenameWorld("00000000-0000-4000-8000-000000000099", "Taken"),
    ).rejects.toMatchObject({
      code: "invalid_request",
      message: "You already have a world with this title.",
    } satisfies Partial<WorldActionError>);
    vi.unstubAllGlobals();
  });

  it("duplicates through POST and returns the new world id", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ worldId: "00000000-0000-4000-8000-0000000000aa" }), {
            status: 200,
          }),
        ),
    );
    await expect(requestDuplicateWorld("00000000-0000-4000-8000-000000000099")).resolves.toBe(
      "00000000-0000-4000-8000-0000000000aa",
    );
    expect(fetch).toHaveBeenCalledWith(
      "/api/worlds/00000000-0000-4000-8000-000000000099/duplicate",
      expect.objectContaining({ method: "POST" }),
    );
    vi.unstubAllGlobals();
  });
});
