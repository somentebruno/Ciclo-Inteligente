import { ThemeProvider } from 'next-themes';
import { useEffect } from 'react';
import { useTheme } from 'next-themes';

function DataThemeSync() {
    const { resolvedTheme } = useTheme();
    useEffect(() => {
        if (!resolvedTheme) return;
        document.documentElement.setAttribute('data-theme', resolvedTheme);
    }, [resolvedTheme]);
    return null;
}

export default function AppThemeProvider({ children }) {
    return (
        <ThemeProvider
            attribute="class"
            defaultTheme="light"
            enableSystem
            storageKey="theme-mode"
        >
            <DataThemeSync />
            {children}
        </ThemeProvider>
    );
}
