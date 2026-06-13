import React from 'react';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import './i18n';
import { AppProvider } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';

jest.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => <div>{children}</div>,
  TileLayer: () => null,
  Marker: ({ children }) => <div>{children}</div>,
}));

jest.mock('leaflet', () => ({
  divIcon: jest.fn(() => ({})),
}));

jest.mock('leaflet/dist/leaflet.css', () => ({}));

const App = require('./App').default;

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

test('renders Telfresh in the navbar', () => {
  render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AppProvider>
            <App />
          </AppProvider>
        </AuthProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  );

  expect(screen.getByText(/Telfresh/i)).toBeInTheDocument();
});
