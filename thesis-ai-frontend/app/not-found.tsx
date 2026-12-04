import { ThemeToggle } from "@/components/ThemeToggle"
import { TransitionLink } from "@/components/TransitionLink"
import { APP_NAME } from "@/lib/config"

export default function NotFound() {
  return (
    <main id="main-content" tabIndex={-1} className="flex min-h-screen items-center justify-center bg-[#f5f5f0] px-6 text-[#14211f]">
      <section className="max-w-md text-center">
        <div className="mb-8 flex justify-center">
          <ThemeToggle />
        </div>
        <p className="text-sm font-semibold uppercase tracking-widest text-luxcie-sage">{APP_NAME} · 404</p>
        <h1 className="mt-3 text-3xl font-semibold">Page not found</h1>
        <p className="mt-3 text-sm leading-6 text-gray-600">The page you’re looking for may have moved or no longer exists.</p>
        <TransitionLink href="/" className="mt-6 inline-flex min-h-11 items-center rounded-full bg-[#14211f] px-5 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luxcie-sage focus-visible:ring-offset-2">
          Return home
        </TransitionLink>
      </section>
    </main>
  )
}
