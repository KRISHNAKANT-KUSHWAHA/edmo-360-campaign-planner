import { signIn } from "../auth";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { LoginFormFields } from "../components/login/LoginFormFields";

async function login(data: FormData) {
  "use server";
  try {
    await signIn("credentials", { email: data.get("email"), password: data.get("password"), redirectTo: "/planner" });
  } catch (error) {
    if (error instanceof AuthError) redirect("/?error=1");
    throw error;
  }
}

const WORKFLOW_HIGHLIGHTS = [
  {
    step: "01",
    title: "Structured briefs & channel plans",
    description: "Turn event goals and budgets into editable multi-channel campaign recommendations.",
  },
  {
    step: "02",
    title: "Server-enforced compliance checks",
    description: "Verify copy limits, outcome claims, and email consent before any asset is approved.",
  },
  {
    step: "03",
    title: "Human approval & audit trail",
    description: "Track every edit, approval, and simulated launch by user and timestamp.",
  },
] as const;

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const ready = Boolean(process.env.DATABASE_URL && process.env.AUTH_SECRET);
  const { error } = await searchParams;

  return (
    <main className="grid min-h-[calc(100vh-4rem)] w-full grid-cols-1 lg:grid-cols-12">
      {/* Left Brand & Context Panel — flows seamlessly from the teal-950 header */}
      <section
        aria-label="About Connected University Campaign Planner"
        className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-teal-950 via-teal-900 to-slate-900 px-6 py-10 text-slate-100 sm:px-10 lg:col-span-6 lg:px-14 lg:py-12 xl:px-20"
      >
        {/* Subtle geometric grid background pattern */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgb(255 255 255) 1px, transparent 1px), linear-gradient(to bottom, rgb(255 255 255) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
        {/* Soft radial teal ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-teal-400/20 blur-3xl"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/20 text-teal-200 ring-1 ring-teal-300/30"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-5 w-5"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3 3 7.5 12 12l9-4.5L12 3Z" />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5.5 10.5v5.25c0 1.1 2.9 3.25 6.5 3.25s6.5-2.15 6.5-3.25V10.5"
              />
            </svg>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-teal-300/30 bg-teal-400/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-widest text-teal-200">
              EDMO 360
            </span>
            <span className="text-xs font-medium text-slate-300">
              Admissions Marketing Suite
            </span>
          </div>
        </div>

        <div className="relative z-10 my-10 max-w-lg lg:my-0">
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:leading-[1.15]">
            Campaign Planner
          </h1>
          <p className="mt-3.5 text-sm leading-relaxed text-teal-50/80 sm:text-base">
            A focused workspace for turning university event briefs into reviewed, compliant,
            ready-to-launch recruitment campaigns.
          </p>

          <ul className="mt-8 space-y-3.5">
            {WORKFLOW_HIGHLIGHTS.map((item) => (
              <li
                key={item.step}
                className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3.5 backdrop-blur-xs transition-colors duration-150 hover:border-teal-300/25 hover:bg-white/[0.07]"
              >
                <span
                  aria-hidden="true"
                  className="mt-0.5 inline-flex h-6 w-7 shrink-0 items-center justify-center rounded-md bg-teal-400/15 font-mono text-[11px] font-semibold text-teal-200 ring-1 ring-teal-300/25"
                >
                  {item.step}
                </span>
                <div>
                  <p className="text-sm font-medium text-white">{item.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-300/90">
                    {item.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/10 pt-5 text-xs text-teal-100/70">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-teal-400" />
            Simulated campaign launches
          </span>
          <span aria-hidden="true" className="hidden text-teal-100/30 sm:inline">
            |
          </span>
          <span>Server-side role &amp; compliance enforcement</span>
        </div>
      </section>

      {/* Right Sign-in Panel */}
      <section
        aria-labelledby="sign-in-heading"
        className="relative flex flex-col items-center justify-center bg-slate-50 px-6 py-12 sm:px-10 lg:col-span-6 lg:px-14"
      >
        {/* Subtle dot pattern */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage: "radial-gradient(rgb(203 213 225) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        <div className="relative z-10 w-full max-w-[440px]">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-7 shadow-lg shadow-slate-900/[0.04] sm:p-9">
            <div className="mb-7">
              <div
                aria-hidden="true"
                className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-600/15"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-5 w-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.75 10.5V7.5a3.75 3.75 0 1 0-7.5 0v3m-1.5 0h10.5a1.5 1.5 0 0 1 1.5 1.5v7.5a1.5 1.5 0 0 1-1.5 1.5H6.75a1.5 1.5 0 0 1-1.5-1.5V12a1.5 1.5 0 0 1 1.5-1.5Z"
                  />
                </svg>
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-700">
                Workspace Access
              </p>
              <h2
                id="sign-in-heading"
                className="mt-1 text-2xl font-semibold tracking-tight text-slate-900"
              >
                Sign in to your account
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Enter your Connected University credentials to continue to the planner.
              </p>
            </div>

            <form action={login} className="space-y-4">
              {!ready && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs font-medium leading-relaxed text-amber-900"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                  >
                    <path
                      fillRule="evenodd"
                      d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495ZM10 5a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 5Zm0 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <p>
                    Sign-in is unavailable until database and authentication setup is complete.
                  </p>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium leading-relaxed text-rose-800"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM8.28 7.22a.75.75 0 0 0-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 1 0 1.06 1.06L10 11.06l1.72 1.72a.75.75 0 1 0 1.06-1.06L11.06 10l1.72-1.72a.75.75 0 0 0-1.06-1.06L10 8.94 8.28 7.22Z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <p>Sign-in failed. Check your credentials or contact the administrator.</p>
                </div>
              )}

              <LoginFormFields ready={ready} />
            </form>
          </div>

          <p className="mt-5 text-center text-xs text-slate-500">
            Restricted to authorized staff accounts. Need access? Contact your administrator.
          </p>
        </div>
      </section>
    </main>
  );
}
