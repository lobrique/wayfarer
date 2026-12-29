import { z } from "zod";

/**
 * Fixed tags for dice modifiers (C3). Custom traits must pick from this list until
 * the roll engine reads them.
 */
export const rollTagSchema = z.enum([
  "persuasion",
  "stealth",
  "force",
  "perception",
  "knowledge",
  "resilience",
]);
export type RollTag = z.infer<typeof rollTagSchema>;

export const traitTypeSchema = z.enum(["strength", "flaw"]);
export type TraitType = z.infer<typeof traitTypeSchema>;

const traitText = z.string().trim().min(1).max(200);

/** One trait the player confirms at creation, from a pool chip or custom generation. */
export const characterTraitEntrySchema = z
  .object({
    traitId: z.uuid().nullable(),
    name: z.string().trim().min(1).max(40),
    type: traitTypeSchema,
    rollTags: z.array(rollTagSchema).min(1).max(3),
    modifier: z.union([z.literal(2), z.literal(-2)]),
    npcReaction: traitText,
    downside: traitText,
    isCustom: z.boolean(),
  })
  .superRefine((trait, ctx) => {
    const expected = trait.type === "strength" ? 2 : -2;
    if (trait.modifier !== expected) {
      ctx.addIssue({
        code: "custom",
        message: "Modifier must match trait type.",
        path: ["modifier"],
      });
    }
    if (!trait.isCustom && !trait.traitId) {
      ctx.addIssue({
        code: "custom",
        message: "Pool traits need a trait id.",
        path: ["traitId"],
      });
    }
    if (trait.isCustom && trait.traitId !== null) {
      ctx.addIssue({
        code: "custom",
        message: "Custom traits cannot use a pool id.",
        path: ["traitId"],
      });
    }
  });

export type CharacterTraitEntry = z.infer<typeof characterTraitEntrySchema>;

export const characterTraitsInputSchema = z.array(characterTraitEntrySchema).min(2).max(3);

export const generateCustomTraitRequestSchema = z.object({
  preset: z.string().trim().min(1),
  type: traitTypeSchema,
  /** Player's one-line pitch; optional on regenerate. */
  hint: z.string().trim().max(120).optional(),
});
export type GenerateCustomTraitRequest = z.infer<typeof generateCustomTraitRequestSchema>;

export const generatedCustomTraitSchema = z.object({
  name: z.string().trim().min(1).max(40),
  rollTags: z.array(rollTagSchema).min(1).max(3),
  npcReaction: traitText,
  downside: traitText,
});

export type GeneratedCustomTrait = z.infer<typeof generatedCustomTraitSchema>;
