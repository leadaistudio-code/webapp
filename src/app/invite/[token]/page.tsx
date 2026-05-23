import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Aurora } from "@/components/ui/aurora";
import { AcceptInviteForm } from "@/components/accept-invite-form";
import { APP_NAME } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const metadata = { title: "Join workspace" };

export default async function AcceptInvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invite = await prisma.invitation.findUnique({
    where: { token },
    include: { company: true },
  });
  const valid = invite && invite.status === "PENDING" && invite.expiresAt > new Date();

  return (
    <div className="relative flex min-h-screen items-center justify-center p-6">
      <Aurora />
      <div className="w-full max-w-md rounded-lg border border-border/70 bg-card/70 p-8 shadow-2xl backdrop-blur-xl">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold">
          <span className="grid h-8 w-8 place-items-center rounded-xl text-primary-foreground [background-image:linear-gradient(135deg,var(--grad-1),var(--grad-2))]">A</span>
          {APP_NAME}
        </Link>

        {valid ? (
          <>
            <h1 className="mt-6 text-2xl font-bold">Join {invite!.company.name}</h1>
            <p className="mt-1 mb-6 text-sm text-muted-foreground">
              You&apos;ve been invited as <span className="font-medium text-foreground">{invite!.role.toLowerCase()}</span>.
              Set up your account for <span className="font-mono">{invite!.email}</span>.
            </p>
            <AcceptInviteForm token={token} />
          </>
        ) : (
          <div className="mt-8 text-center">
            <AlertCircle className="mx-auto h-10 w-10 text-danger" />
            <h1 className="mt-4 text-xl font-bold">Invitation unavailable</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              This invite link is invalid, has been revoked, or has expired. Ask your workspace owner for a new one.
            </p>
            <Link href="/login" className="mt-6 inline-block"><Button variant="outline">Go to login</Button></Link>
          </div>
        )}
      </div>
    </div>
  );
}
