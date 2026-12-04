import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import { FeedbackButton } from '@/components/FeedbackButton'
import { WorkspaceShell } from '@/components/WorkspaceShell'
import { APP_NAME } from '@/lib/config'
import { Providers } from './providers'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: `${APP_NAME} — Academic Research Workspace`,
    template: `%s | ${APP_NAME}`,
  },
  description:
    'Search academic papers across scholarly sources and explore AI-generated literature reviews with citations linked to their source papers.',
  openGraph: {
    title: APP_NAME,
    description:
      'Search academic papers and explore literature reviews with citations linked to their source papers.',
    siteName: APP_NAME,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: APP_NAME,
    description:
      'Search academic papers and explore literature reviews with citations linked to their source papers.',
  },
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'white' },
    { media: '(prefers-color-scheme: dark)', color: 'black' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <a className="skip-link" href="#main-content">Skip to main content</a>
        <Providers><WorkspaceShell>{children}</WorkspaceShell></Providers>
        <Script
          id="theme-init"
          strategy="beforeInteractive"
        >
          {`try {
  const savedTheme = localStorage.getItem("luxcie-theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = savedTheme === "light" || savedTheme === "dark" ? savedTheme : prefersDark ? "dark" : "light";
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.classList.toggle("light", theme === "light");
  document.documentElement.style.colorScheme = theme;
} catch (error) {
  console.error("Unable to initialize the saved theme preference.", error);
}`}
        </Script>
        {process.env.NODE_ENV === 'production' && process.env.NEXT_PUBLIC_CLARITY_ID && (
          <Script id="microsoft-clarity" strategy="afterInteractive">
            {`(function(c,l,a,r,i,t,y){
  c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
  t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
  y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", "${process.env.NEXT_PUBLIC_CLARITY_ID}");`}
          </Script>
        )}
        <FeedbackButton />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
