import { RosterBrowser } from '../components/RosterBrowser';
import { PageHeader } from '../components/ui';
import { useData } from '../data/DataContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function GodsPage() {
  const { dataset } = useData();
  useDocumentMeta('Gods', `All ${dataset.gods.length} playable SMITE 2 gods with roles, aspects and filters.`);
  const full = dataset.gods.filter((g) => g.detailLevel === 'full').length;
  return (
    <>
      <PageHeader
        title="Gods"
        intro={`All ${dataset.gods.length} playable gods as listed on the SMITE 2 Wiki for ${dataset.meta.currentPatch}. ${full} have full guides with aspects, builds and matchups; the rest show roster facts until they are reviewed.`}
      />
      <RosterBrowser headingId="roster" />
    </>
  );
}
