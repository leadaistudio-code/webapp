import Link from "next/link";
import { APP_NAME } from "@/lib/constants";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden p-12 text-primary-foreground lg:flex [background-image:linear-gradient(150deg,var(--grad-1),var(--grad-2),var(--grad-3))]">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-40" />
        <Link href="/" className="relative flex items-center gap-2 text-xl font-bold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15 backdrop-blur">A</span>
          {APP_NAME}
        </Link>
        <div>
          <p className="text-3xl font-semibold leading-snug">
            Your AI workforce, reporting for duty.
          </p>
          <p className="mt-4 max-w-md text-primary-foreground/80">
            A CEO agent and nine specialists that research your business, propose what to do next,
            and execute the moment you approve.
          </p>
        </div>
        <p className="text-sm text-primary-foreground/70">
          Runs in demo mode with no API key — add OpenAI later for live AI.
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
