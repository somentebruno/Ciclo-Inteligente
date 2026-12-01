import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import AppThemeProvider from './Providers/ThemeProvider';

const appName = import.meta.env.VITE_APP_NAME || 'Ciclo Inteligente';

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.jsx`,
            import.meta.glob('./Pages/**/*.jsx'),
        ),
    setup({ el, App, props }) {
        createRoot(el).render(
            <AppThemeProvider>
                <App {...props} />
            </AppThemeProvider>
        );
    },
    progress: {
        color: '#3577fb',
    },
});
