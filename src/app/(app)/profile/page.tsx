import { redirect } from "next/navigation";
import { Building2, Shield, CalendarDays } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProfileDetailsForm, PasswordForm } from "@/components/profile-forms";
import { initials } from "@/lib/utils";

export const metadata = { title: "Your profile" };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const joined = new Date(user.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Your profile</h1>
        <p className="text-sm text-muted-foreground">Manage your account details and password.</p>
      </div>

      {/* Identity card */}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-5 p-6">
          <span className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl text-2xl font-bold text-primary-foreground [background-image:linear-gradient(135deg,var(--grad-1),var(--grad-2),var(--grad-3))]">
            {initials(user.name)}
          </span>
          <div className="min-w-0">
            <h2 className="text-xl font-semibold">{user.name}</h2>
            <p className="text-sm text-muted-foreground">{user.email}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Badge tone={user.role === "OWNER" ? "primary" : "muted"}><Shield className="h-3 w-3" /> {user.role.toLowerCase()}</Badge>
              <span className="inline-flex items-center gap-1"><Building2 className="h-3.5 w-3.5" /> {user.company.name}</span>
              <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> Joined {joined}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Edit details */}
      <Card>
        <CardHeader>
          <CardTitle>Account details</CardTitle>
          <CardDescription>Update your name and sign-in email.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileDetailsForm name={user.name} email={user.email} />
        </CardContent>
      </Card>

      {/* Password */}
      <Card>
        <CardHeader>
          <CardTitle>Password</CardTitle>
          <CardDescription>Change the password you use to log in.</CardDescription>
        </CardHeader>
        <CardContent>
          <PasswordForm />
        </CardContent>
      </Card>
    </div>
  );
}
