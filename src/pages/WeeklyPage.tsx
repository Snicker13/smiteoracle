import { MetaStrip } from '../components/MetaStrip';
import { RankToggle } from '../components/RankToggle';
import { Movers } from '../components/Movers';
import { PageHeader } from '../components/ui';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

/** The current meta at a glance: strongest god per role and this week's biggest win-rate changes. */
export default function WeeklyPage() {
  useDocumentMeta('Weekly meta', 'The strongest SMITE 2 god in each role and the biggest win-rate movers of the week, from ranked games.');
  return (
    <div className="space-y-12">
      <PageHeader title="Weekly meta" intro="Who is strongest in each role right now, and who rose or fell most this week. Updated every day from ranked Conquest games.">
        <RankToggle />
      </PageHeader>
      <MetaStrip />
      <Movers />
    </div>
  );
}
