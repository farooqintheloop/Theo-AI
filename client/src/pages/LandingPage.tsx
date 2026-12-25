import { ArrowRight, Hotel, MessageCircle, Sparkles, UtensilsCrossed } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '@/components/layout/Logo'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/hooks/useAuth'

const steps = [
  {
    title: 'Register your hotel or restaurant',
    body: 'Create an account and tell THEO about your business, hours, and contact details.',
  },
  {
    title: 'Train one AI receptionist',
    body: 'Add FAQs, rooms, menus, and policies. THEO answers only from your information.',
  },
  {
    title: 'Embed the chat widget',
    body: 'Paste one script on your website. Guests can ask questions and leave booking requests.',
  },
]

export function LandingPage() {
  const { user, loading } = useAuth()
  const signedIn = Boolean(user)

  return (
    <div className="min-h-svh bg-[#f4f2f7]">
      <header className="mx-auto flex max-w-4xl items-center justify-between px-5 py-5">
        <Logo />
        <div className="flex items-center gap-3">
          {loading ? (
            <span className="h-9 w-20 animate-pulse rounded-full bg-zinc-200" />
          ) : signedIn ? (
            <Link
              to={user?.onboardingComplete ? '/dashboard' : '/onboarding'}
              className="text-sm font-semibold text-theo"
            >
              Open dashboard
            </Link>
          ) : (
            <Link to="/login" className="text-sm font-semibold text-theo">
              Login
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 pb-16">
        <section className="overflow-hidden rounded-[2rem] bg-theo px-6 py-10 text-white shadow-sm md:px-10">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-[0.16em] uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            AI receptionist
          </p>
          <h1 className="mt-4 max-w-xl text-3xl font-bold tracking-tight md:text-4xl">
            Meet your next AI employee
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-6 text-white/80 md:text-base">
            THEO answers guest questions, captures booking enquiries, and works from your hotel or
            restaurant knowledge — not generic internet answers.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {signedIn ? (
              <Link to={user?.onboardingComplete ? '/dashboard' : '/onboarding'} className="sm:w-auto">
                <Button className="bg-white text-theo hover:bg-theo-soft">
                  Continue to dashboard
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/register" className="sm:w-auto">
                  <Button className="bg-white text-theo hover:bg-theo-soft">
                    Get started
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/login" className="sm:w-auto">
                  <Button
                    variant="secondary"
                    className="border-white/30 bg-transparent text-white hover:bg-white/10"
                  >
                    Login
                  </Button>
                </Link>
              </>
            )}
          </div>
        </section>

        <section className="mt-6 grid gap-3 sm:grid-cols-2">
          <article className="rounded-3xl bg-white p-5 shadow-sm">
            <Hotel className="h-5 w-5 text-theo" />
            <h2 className="mt-3 font-semibold">Hotels</h2>
            <p className="mt-1 text-sm text-theo-muted">
              Check-in times, room types, and booking requests — passed to your team, never invented.
            </p>
          </article>
          <article className="rounded-3xl bg-white p-5 shadow-sm">
            <UtensilsCrossed className="h-5 w-5 text-theo" />
            <h2 className="mt-3 font-semibold">Restaurants</h2>
            <p className="mt-1 text-sm text-theo-muted">
              Hours, menus, and reservation requests collected as enquiries in your dashboard.
            </p>
          </article>
        </section>

        <section className="mt-10">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-theo" />
            <h2 className="text-lg font-bold">How THEO works</h2>
          </div>
          <ol className="mt-4 space-y-3">
            {steps.map((step, index) => (
              <li key={step.title} className="flex gap-4 rounded-3xl bg-white p-4 shadow-sm">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-theo-soft text-sm font-bold text-theo">
                  {index + 1}
                </span>
                <div>
                  <p className="font-semibold">{step.title}</p>
                  <p className="mt-1 text-sm text-theo-muted">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t border-zinc-200 px-5 py-6 text-center text-xs text-theo-muted">
        <Link to="/privacy" className="font-medium text-theo">
          Privacy
        </Link>
        {' · '}
        <Link to="/terms" className="font-medium text-theo">
          Terms
        </Link>
      </footer>
    </div>
  )
}
