import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ThermoSyncProvider } from './hooks/useThermoSync';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <ThermoSyncProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ThermoSyncProvider>
  );
}
