import type { IllustrationBrief } from "@/contracts";

export type GeneratedIllustration = {
  bytes: Uint8Array;
  contentType: string;
};

export type IllustrationImageAdapter = {
  readonly id: string;
  generate(input: { brief: IllustrationBrief; prompt: string }): Promise<GeneratedIllustration>;
};
