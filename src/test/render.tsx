import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { DataProvider } from '../data/DataContext';
import { App } from '../App';
import type { Dataset } from '../types/data';

export let currentLocation = '';
function LocationSpy() {
  const l = useLocation();
  currentLocation = l.pathname + l.search;
  return null;
}

export function renderAt(url: string, dataset?: Dataset) {
  return render(
    <DataProvider dataset={dataset}>
      <MemoryRouter initialEntries={[url]}>
        <App />
        <Routes><Route path="*" element={<LocationSpy />} /></Routes>
      </MemoryRouter>
    </DataProvider>,
  );
}
