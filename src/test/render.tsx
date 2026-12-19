import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { DataProvider } from '../data/DataContext';
import { App } from '../App';
import type { Dataset } from '../types/data';

export let currentLocation = '';
function LocationSpy() {
  const l = useLocation();
  currentLocation = l.pathname + l.search;
  return null;
}

/** Lets tests press the browser's Back button. */
export let goBack: () => void = () => {};
function BackSpy() {
  const navigate = useNavigate();
  goBack = () => navigate(-1);
  return null;
}

export function renderAt(url: string | string[], dataset?: Dataset) {
  const entries = Array.isArray(url) ? url : [url];
  return render(
    <DataProvider dataset={dataset}>
      <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
        <App />
        <Routes><Route path="*" element={<><LocationSpy /><BackSpy /></>} /></Routes>
      </MemoryRouter>
    </DataProvider>,
  );
}
