'use client';
import { ThemeProvider } from 'next-themes';
import * as Tooltip from '@radix-ui/react-tooltip';
import { Toaster } from 'sonner';
import { HydrateStore, useImu } from '@/lib/store';
import { useEffect, type ReactNode } from 'react';
export function Providers({children}:{children:ReactNode}) {
 const language=useImu(s=>s.preferences.language);
 useEffect(()=>{document.documentElement.lang=language;},[language]);
 return <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange><Tooltip.Provider><HydrateStore/>{children}<Toaster position="bottom-right" richColors theme="system"/></Tooltip.Provider></ThemeProvider>;
}
