import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getSession } from "@/lib/auth";

export const metadata = { title: "Get started" };

export default async function RegisterPage() {
  if (await getSession()) redirect("/dashboard");
  // Private deployment: no public sign-up — send visitors to the login page.
  if (process.env.ALLOW_REGISTRATION !== "true") redirect("/login");
  return (
    <div>
      <h1 className="text-2xl font-bold">Build your AI team</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        Tell us about your company and we&apos;ll provision your full agent roster.
      </p>
      <AuthForm mode="register" />
    </div>
  );
}
