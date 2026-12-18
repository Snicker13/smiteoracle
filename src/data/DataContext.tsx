import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Dataset } from '../types/data';
import { createDataSource, type DataSource } from './provider';
import { localDataset } from './index';

const Ctx = createContext<DataSource | null>(null);

export function DataProvider({ children, dataset = localDataset }: { children: ReactNode; dataset?: Dataset }) {
  const source = useMemo(() => createDataSource(dataset), [dataset]);
  return <Ctx.Provider value={source}>{children}</Ctx.Provider>;
}

export function useData(): DataSource {
  const v = useContext(Ctx);
  if (!v) throw new Error('useData must be used inside <DataProvider>');
  return v;
}
