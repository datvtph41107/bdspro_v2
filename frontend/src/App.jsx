import React, { useState } from 'react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { createStore } from './redux/store.js';
import AppRoutes from './routes/index.jsx';
import ApplicationProvider from './app/ApplicationProvider.jsx';

export default function App({ runtime }) {
    const [store] = useState(() => createStore(
        runtime.initialRecord,
        runtime.initialRegistrationLink?.email || runtime.initialResetLink?.email || '',
        runtime.initialCallback?.from === 'register',
    ));
    return (
        <Provider store={store}>
            <BrowserRouter>
                <ApplicationProvider runtime={runtime}>
                    <AppRoutes />
                </ApplicationProvider>
            </BrowserRouter>
        </Provider>
    );
}
