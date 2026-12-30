import "server-only";

/** Shared model instruction for scene_outcome / opening choice generation. */
export const FORWARD_LOOKING_CHOICES_RULE = `Choices are forward-looking only: each button is something the player could do next from this moment onward. Never offer a choice that repeats or lightly rephrases an action the narration already showed the player doing in this scene, or the action they just took this turn. If the scene ends mid-conversation, offer how to continue, escalate, or change tack — not the same line again.`;
