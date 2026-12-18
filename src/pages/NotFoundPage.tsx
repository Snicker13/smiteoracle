import { Link } from 'react-router-dom';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function NotFoundPage({ message }: { message?: string }) {
  useDocumentMeta('Page not found');
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <h1 className="font-display text-4xl">Nothing here</h1>
      <p className="mt-3 text-mist">{message ?? 'This page does not exist. Check the address or start from the god roster.'}</p>
      <Link to="/gods" className="mt-6 inline-block rounded border border-gold-dim px-4 py-2 font-cond text-gold-soft hover:bg-gold/10">
        Browse gods
      </Link>
    </div>
  );
}
