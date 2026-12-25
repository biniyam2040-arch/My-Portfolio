import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, Link, createRootRouteWithContext, useRouter, HeadContent, Scripts, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { LanguageProvider } from "../i18n/LanguageContext";

function NotFoundComponent() {
  return <main className="not-found"><div><h1>404</h1><h2>Page not found</h2><p>The page you’re looking for doesn’t exist or has moved.</p><Link className="button button-primary" to="/">Back to Biniyam’s portfolio</Link></div></main>;
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => { reportLovableError(error, { boundary: "tanstack_root_error_component" }); }, [error]);
  return <main className="error-page"><div><h1>This page didn’t load</h1><p>You can try again or return to Biniyam’s portfolio.</p><div className="hero-actions"><button className="button button-primary" onClick={() => { router.invalidate(); reset(); }}>Try again</button><a className="button button-outline" href="/">Go home</a></div></div></main>;
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Biniyam Weldemikael — Developer Portfolio" },
      { name: "description", content: "Biniyam Weldemikael’s full-stack development and AI-powered application portfolio." },
      { name: "author", content: "Biniyam Weldemikael" },
      { property: "og:title", content: "Biniyam Weldemikael — Developer Portfolio" },
      { property: "og:description", content: "Practical digital experiences and intelligent solutions built with purpose." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Noto+Sans+Arabic:wght@400;600;700&family=Noto+Sans+Ethiopic:wght@400;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return <html lang="en"><head><HeadContent /></head><body>{children}<Scripts /></body></html>;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return <QueryClientProvider client={queryClient}><LanguageProvider><Outlet /></LanguageProvider></QueryClientProvider>;
}
