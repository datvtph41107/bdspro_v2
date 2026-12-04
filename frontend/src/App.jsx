import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import AppRoutes from './routes/index.jsx';
import ApplicationProvider from './app/ApplicationProvider.jsx';

export default function App({ runtime }) {
  return <BrowserRouter>
    <ApplicationProvider runtime={runtime}>
      <AppRoutes />
    </ApplicationProvider>
  </BrowserRouter>;
}
