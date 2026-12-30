import { Compass, GraduationCap, FlaskConical } from "lucide-react";
import Link from "next/link";
import { QA_ANIME_COURTYARD_BENCHMARK_PARAM } from "./qa-genre-presets";
import { CHOICE } from "./fields";

export function NewWorldEntry() {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm leading-relaxed text-muted">
        Pick how you want to set up your next world. You can switch paths anytime before you create
        it.
      </p>
      <div className="flex flex-col gap-3">
        <EntryCard
          href="/worlds/new/romance"
          icon={GraduationCap}
          title="Guided romance academy"
          description="Six campus presets, relationship defaults, and a step-by-step opening."
          badge="Recommended for v2"
        />
        <EntryCard
          href="/worlds/new/classic"
          icon={Compass}
          title="Classic creator"
          description="All genre presets, from frontier fantasy to cyberpunk and slice-of-life."
        />
        <EntryCard
          href={`/worlds/new/romance?benchmark=${QA_ANIME_COURTYARD_BENCHMARK_PARAM}`}
          icon={FlaskConical}
          title="QA · Anime courtyard benchmark"
          description="One-tap test preset: multiple romance rivals, light rom-com tone—use when comparing engine quality across genres."
          badge="QA / dev"
        />
      </div>
    </div>
  );
}

function EntryCard({
  href,
  icon: Icon,
  title,
  description,
  badge,
}: {
  href: string;
  icon: typeof GraduationCap;
  title: string;
  description: string;
  badge?: string;
}) {
  return (
    <Link href={href} className={`${CHOICE} flex flex-col gap-2 px-4 py-4 no-underline`}>
      <span className="flex items-center gap-2">
        <Icon aria-hidden className="size-5 shrink-0 text-accent" />
        <span className="font-serif text-lg font-medium text-ink">{title}</span>
      </span>
      {badge ? (
        <span className="w-fit rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-muted">
          {badge}
        </span>
      ) : null}
      <span className="text-sm leading-relaxed text-muted">{description}</span>
    </Link>
  );
}
