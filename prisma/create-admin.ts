// Create (or update the password of) a single owner account — for private
// deployments where public sign-up is disabled. Reads credentials from env:
//
//   ADMIN_EMAIL=you@example.com \
//   ADMIN_PASSWORD='a-strong-password' \
//   ADMIN_NAME='Your Name' \
//   ADMIN_COMPANY='Your Company' \
//   npm run create:admin
//
// Idempotent: re-running with the same email resets that user's password and
// leaves their company/agents intact. Provisions the 10-agent roster on first
// run. Does NOT run a standup (no OpenAI cost).
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";
import { provisionCompany } from "../src/lib/provision";

async function main() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME ?? "Owner";
  const companyName = process.env.ADMIN_COMPANY ?? "My Company";

  if (!email || !password) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (and optionally ADMIN_NAME, ADMIN_COMPANY).");
  }
  if (password.length < 8) {
    throw new Error("ADMIN_PASSWORD must be at least 8 characters.");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    await prisma.user.update({ where: { email }, data: { passwordHash, name } });
    console.log(`• reset password for existing owner: ${email}`);
    return;
  }

  const company = await prisma.company.create({ data: { name: companyName } });
  await prisma.user.create({
    data: { email, name, role: "OWNER", companyId: company.id, passwordHash },
  });
  await provisionCompany(company.id);
  console.log(`• created owner ${email} + company "${companyName}" with full agent roster`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
