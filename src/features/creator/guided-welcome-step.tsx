import { ROMANCE_V2_UPCOMING } from "./guided-setup";

export function GuidedWelcomeStep() {
  return (
    <section className="flex flex-col gap-6">
      <div>
        <h2 className="font-serif text-2xl leading-tight font-semibold">Guided romance setup</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          A short walk through the academy presets: pick your campus, set the mood, name your
          character, tune the rules, then lock an opening before Wayfarer builds the world.
        </p>
      </div>

      <div className="rounded-xl border border-line bg-surface p-4">
        <h3 className="text-sm font-medium">In this guided path</h3>
        <ol className="mt-2 list-decimal pl-5 text-sm leading-relaxed text-muted">
          <li>Optionally pick fiction trope shapes for tone (no real titles).</li>
          <li>Start fresh or branch a saved academy into a what-if term.</li>
          <li>Set cast size, POV, and how far scenes roam.</li>
          <li>Choose solo play, pass-and-play, or partner library co-op.</li>
          <li>Decide whether a sealed secret stays hidden until you earn the reveal.</li>
          <li>Choose one of six academy presets and a library title.</li>
          <li>Confirm story mode and relationship rules.</li>
          <li>Cast yourself with traits from the preset pool.</li>
          <li>Generate or write the opening premise.</li>
        </ol>
      </div>

      {ROMANCE_V2_UPCOMING.length > 0 ? (
        <div>
          <h3 className="text-sm font-medium text-muted">Coming in later updates</h3>
          <ul className="mt-2 flex flex-col gap-2">
            {ROMANCE_V2_UPCOMING.map(({ id, label, blurb }) => (
              <li
                key={id}
                className="rounded-lg border border-dashed border-line px-3 py-2.5 text-sm leading-snug text-muted"
              >
                <span className="font-medium text-ink/70">{label}</span>
                <span className="mt-0.5 block text-muted">{blurb}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
