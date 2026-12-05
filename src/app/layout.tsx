import type { Metadata } from 'next';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './globals.css';
import './feature.css';
import './operations.css';
import './impact.css';
import './analytics.css';
import './management.css';
import './ecosystem.css';
import './public.css';
import { Providers } from '@/components/providers';
export const metadata: Metadata={title:{default:'IMU — Smart Business. Less Waste. Lower Emissions.',template:'%s · IMU'},description:'A Bangladesh-first demo for financial intelligence, demand forecasting and sustainability.',icons:{icon:'/imu.svg'}};
export default function RootLayout({children}:{children:React.ReactNode}) {
 return <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning><body><Providers>{children}</Providers></body></html>;
}
