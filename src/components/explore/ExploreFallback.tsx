import { ListRow } from '@/design-kit/ui';
import type { ExploreGroup } from '@/a2ui/surfaces/explore';

/** Plain list of the same features, shown if the A2UI surface cannot render. */
export function ExploreFallback({ groups }: { groups: readonly ExploreGroup[] }) {
    return (
        <div className="flex flex-col gap-4">
            {groups.map((g) => (
                <section key={g.id} aria-labelledby={`explore-fb-${g.id}`} className="space-y-1">
                    <h2 id={`explore-fb-${g.id}`} className="text-base font-bold text-text">{g.title}</h2>
                    {g.features.map((f) => (
                        <ListRow key={f.id} href={f.href} icon={f.icon} title={f.title} subtitle={f.benefit} />
                    ))}
                </section>
            ))}
        </div>
    );
}
