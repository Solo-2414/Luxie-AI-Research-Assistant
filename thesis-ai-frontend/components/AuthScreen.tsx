"use client"

import { type FormEvent, type ReactNode, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Eye, EyeOff, Loader2, Search, Sparkles } from "lucide-react"
import { TransitionLink } from "@/components/TransitionLink"
import { ThemeToggle } from "@/components/ThemeToggle"
import { useAuth, type AuthUser } from "@/context/AuthContext"
import { API_BASE_URL, APP_NAME } from "@/lib/config"

type AuthMode = "login" | "signup"

function GoogleMark() {
  return <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true"><path fill="#4285F4" d="M21.35 12.27c0-.74-.07-1.45-.2-2.13H12v4.03h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.69 2.91-4.18 2.91-7.29Z" /><path fill="#34A853" d="M12 21.88c2.63 0 4.84-.87 6.45-2.36l-3.14-2.45c-.87.58-1.98.92-3.31.92-2.54 0-4.69-1.72-5.46-4.03H3.3v2.53A9.74 9.74 0 0 0 12 21.88Z" /><path fill="#FBBC05" d="M6.54 13.96A5.86 5.86 0 0 1 6.23 12c0-.68.12-1.34.31-1.96V7.51H3.3A9.75 9.75 0 0 0 2.25 12c0 1.57.38 3.05 1.05 4.49l3.24-2.53Z" /><path fill="#EA4335" d="M12 6.01c1.43 0 2.71.49 3.72 1.46l2.79-2.79C16.84 3.1 14.63 2.12 12 2.12a9.74 9.74 0 0 0-8.7 5.39l3.24 2.53C7.31 7.73 9.46 6.01 12 6.01Z" /></svg>
}

interface AuthScreenProps {
  mode: AuthMode
}

interface FloatingFieldProps {
  id: string
  label: string
  type: string
  value: string
  autoComplete: string
  onChange: (value: string) => void
  required?: boolean
  helperText?: string
  error?: string
  trailing?: ReactNode
}

function FloatingField({ id, label, type, value, autoComplete, onChange, required, helperText, error, trailing }: FloatingFieldProps) {
  const [focused, setFocused] = useState(false)

  return (
    <div>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={type}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          required={required}
          aria-label={label}
          aria-invalid={Boolean(error)}
          aria-describedby={[helperText && `${id}-help`, error && `${id}-error`].filter(Boolean).join(" ") || undefined}
          className={`w-full rounded-xl border bg-white px-3.5 pb-2.5 pt-6 text-sm text-slate-900 outline-none transition duration-200 ${trailing ? "pr-12" : ""} ${focused ? "border-luxcie-sage ring-2 ring-luxcie-sage/30" : "border-slate-200"}`}
        />
        <label htmlFor={id} className={`pointer-events-none absolute left-3.5 top-2.5 text-xs leading-4 text-slate-400 transition-colors duration-200 ${focused ? "text-luxcie-sage" : ""}`}>
          {label}
        </label>
        {trailing}
      </div>
      {helperText ? <p id={`${id}-help`} className="mt-1.5 text-xs text-slate-500">{helperText}</p> : null}
      {error ? <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-rose-700">{error}</p> : null}
    </div>
  )
}

export function AuthScreen({ mode }: AuthScreenProps) {
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const router = useRouter()
  const { login } = useAuth()
  const isSignup = mode === "signup"

  useEffect(() => {
    const error = new URLSearchParams(window.location.search).get("auth_error")
    if (!error) return
    const messages: Record<string, string> = {
      google_not_configured: "Google sign-in is not configured yet. You can continue with email.",
      google_cancelled: "Google sign-in was cancelled.",
      google_state: "Your sign-in session expired. Please try again.",
      google_account_conflict: "This email is linked to a different Google account. Sign in with that account or use email.",
      google_failed: "Google sign-in could not be completed. Please try again.",
    }
    setMessage(messages[error] ?? messages.google_failed)
    window.history.replaceState(null, "", window.location.pathname)
  }, [])

  function startGoogleAuth() {
    setMessage(null)
    setGoogleLoading(true)
    window.location.assign(`${API_BASE_URL}/api/auth/google/start`)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage(null)
    if (password.length < 8) {
      setPasswordError("Password must be at least 8 characters.")
      return
    }
    setPasswordError(null)
    if (!event.currentTarget.reportValidity()) return
    setSubmitting(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/${isSignup ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(isSignup ? { email, password, full_name: name } : { email, password }),
      })
      const body = (await response.json().catch(() => null)) as (AuthUser & { detail?: string }) | null
      if (!response.ok) throw new Error(typeof body?.detail === "string" ? body.detail : "Unable to authenticate")
      await login(body?.id ? { id: body.id, email: body.email, full_name: body.full_name } : undefined)
      router.push("/research")
    } catch (requestError) {
      setMessage(requestError instanceof TypeError ? `Unable to reach the API at ${API_BASE_URL}.` : requestError instanceof Error ? requestError.message : "Unable to authenticate")
    } finally {
      setSubmitting(false)
    }
  }

  // TODO: Add a forgot-password flow once the backend supports password resets.

  return (
    <main id="main-content" tabIndex={-1} className="grid min-h-screen bg-[#f5f5f0] text-luxcie-ink md:grid-cols-2">
      <ThemeToggle className="fixed right-4 top-4 z-40" />
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-luxcie-ink via-[#18312d] to-luxcie-sage-dark p-10 text-white md:flex md:flex-col md:justify-between lg:p-14">
        <div className="pointer-events-none absolute inset-0 opacity-25 [background-image:linear-gradient(rgba(148,163,184,0.16)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.16)_1px,transparent_1px)] [background-size:48px_48px]" aria-hidden="true" />
        <div className="pointer-events-none absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-luxcie-sage/25 blur-3xl" aria-hidden="true" />
        <div className="relative">
          <TransitionLink href="/landing" className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-slate-950"><Sparkles className="h-4 w-4" aria-hidden="true" /></span>{APP_NAME}</TransitionLink>
        </div>
        <div className="relative max-w-lg py-16">
          <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-[#bfd6ce]"><Search className="h-5 w-5" aria-hidden="true" /></div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#bfd6ce]">Your research, accelerated</p>
          <h2 className="mt-5 text-3xl font-medium leading-tight tracking-[-0.03em] text-white lg:text-4xl">Search research papers. Explore cited reviews.</h2>
          <p className="mt-6 max-w-sm text-sm leading-6 text-slate-300">Search scholarly sources, then explore an AI-generated literature review with citations linked to the source papers.</p>
        </div>
        <div className="relative flex items-center gap-2 text-xs text-slate-400"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" /> Built for careful researchers</div>
      </aside>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 lg:px-14">
        <div className="w-full max-w-md">
            <div className="mb-8 flex items-center justify-between md:hidden"><TransitionLink href="/landing" className="flex items-center gap-2 text-sm font-semibold"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-luxcie-ink text-white"><Sparkles className="h-4 w-4" aria-hidden="true" /></span>{APP_NAME}</TransitionLink></div>
            <div className="mb-8"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-luxcie-sage">{isSignup ? "Begin your research practice" : "Welcome back"}</p><h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-luxcie-ink">{isSignup ? "Create your account" : `Sign in to ${APP_NAME}`}</h1><p className="mt-2 text-sm leading-6 text-slate-500">{isSignup ? "Build better literature reviews with evidence you can verify." : "Pick up your research workflow where you left off."}</p></div>

            <button type="button" onClick={startGoogleAuth} disabled={googleLoading || submitting} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-luxcie-sage/50 hover:bg-luxcie-sage-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luxcie-sage focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60">
              {googleLoading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <GoogleMark />}
              {googleLoading ? "Connecting to Google..." : "Continue with Google"}
            </button>
            <p className="mt-2 text-center text-xs text-slate-500">New here? We’ll create your account securely.</p>
            <div className="my-7 flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200" />Or continue with email<span className="h-px flex-1 bg-slate-200" /></div>

          <form noValidate onSubmit={handleSubmit} className="space-y-4">
            {isSignup ? <FloatingField id="name" label="Full name" type="text" autoComplete="name" value={name} onChange={setName} required /> : null}
            <FloatingField id="email" label="Email address" type="email" autoComplete="email" value={email} onChange={setEmail} required />
            <FloatingField
              id="password"
              label="Password"
              type={showPassword ? "text" : "password"}
              autoComplete={isSignup ? "new-password" : "current-password"}
              value={password}
              onChange={(value) => {
                setPassword(value)
                if (value.length >= 8) setPasswordError(null)
              }}
              required
              helperText="At least 8 characters"
              error={passwordError ?? undefined}
              trailing={<button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">{showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}</button>}
            />
            {message ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-900">{message}</p> : null}
            <button type="submit" disabled={submitting || googleLoading} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-luxcie-ink px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-luxcie-sage-dark focus:outline-none focus:ring-2 focus:ring-luxcie-sage focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60">{submitting ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />{isSignup ? "Creating account..." : "Signing in..."}</> : isSignup ? "Create account" : "Sign in"}</button>
          </form>

          <p className="mt-7 text-center text-sm text-slate-500">{isSignup ? "Already have an account?" : `New to ${APP_NAME}?`} <TransitionLink href={isSignup ? "/login" : "/signup"} className="font-semibold text-luxcie-sage hover:text-luxcie-sage-dark">{isSignup ? "Sign in" : "Create an account"}</TransitionLink></p>
        </div>
      </section>
    </main>
  )
}
