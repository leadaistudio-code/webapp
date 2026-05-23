import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getSession } from "@/lib/auth";

export const metadata = { title: "Log in" };

export default async function LoginPage() {
  if (await getSession()) redirect("/dashboard");
  // Only advertise the demo account when public sign-up / demo mode is on.
  // On a private deployment this keeps the seeded demo creds out of the UI.
  const showDemo = process.env.ALLOW_REGISTRATION === "true";
  return (
    <div>
      <h1 className="text-2xl font-bold">Welcome back</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        Log in to your command centre.
        {showDemo && (
          <>
            {" "}Demo: <span className="font-mono">demo@jarvis.test</span> / <span className="font-mono">password123</span>
          </>
        )}
      </p>
      <AuthForm mode="login" />
    </div>
  );
}
