import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import ApplicationProvider from './app/ApplicationProvider.jsx';

export default function App({ runtime }) {
  return <BrowserRouter>
    <ApplicationProvider runtime={runtime}/>
  </BrowserRouter>;
}
