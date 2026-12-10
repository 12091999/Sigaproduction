import React, { useEffect, useState } from 'react';
import { createBrowserRouter, matchRoutes } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { App } from '../../../frontend/src/App';
import { router } from '../../../frontend/src/router';
import { queryClient } from '../../../frontend/src/utilites/queryClient';
import { dynamicActivateLocale, getClientLocale, getSupportedLocale } from '../../../frontend/src/locales';
import { generateThemeColors, type ThemeColors } from '../../../frontend/src/utilites/themeColors';


export default function SpaApp() {
    const [readyState, setReadyState] = useState<{
        browserRouter: ReturnType<typeof createBrowserRouter>;
        locale: string;
        themeColors: ThemeColors;
    } | null>(null);

    useEffect(() => {
        let active = true;

        async function bootstrap() {
            const rawLocale = getClientLocale();
            const locale = getSupportedLocale(rawLocale);
            await dynamicActivateLocale(locale);
            const themeColors = generateThemeColors();

            const matches = matchRoutes(router, window.location)?.filter((m) => m.route.lazy);
            if (matches && matches.length > 0) {
                await Promise.all(
                    matches.map(async (m) => {
                        const routeModule = typeof m.route.lazy === 'function' ? await m.route.lazy() : undefined;
                        Object.assign(m.route, { ...routeModule, lazy: undefined });
                    })
                );
            }

            const browserRouter = createBrowserRouter(router);

            if (active) {
                setReadyState({ browserRouter, locale: rawLocale, themeColors });
            }
        }

        bootstrap();

        return () => {
            active = false;
        };
    }, []);

    if (!readyState) {
        return null;
    }

    return (
        <App
            queryClient={queryClient}
            locale={readyState.locale}
            themeColors={readyState.themeColors}
            ssrStyled={true}
        >
            <RouterProvider router={readyState.browserRouter} />
        </App>
    );
}
