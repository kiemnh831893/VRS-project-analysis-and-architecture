
import { prisma } from '../lib/prisma.js';
import { hashPassword } from '../services/auth.service.js';
import { UserRole } from '../generated/prisma/enums.js';

async function main() {
  const fullName = process.env.BOOTSTRAP_ADMIN_NAME;
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const phone = process.env.BOOTSTRAP_ADMIN_PHONE;
  const nationalId = process.env.BOOTSTRAP_ADMIN_NATIONAL_ID;
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;

  if (!fullName || !email || !phone || !nationalId || !password) {
    throw new Error('Missing bootstrap admin environment variables.');
  }

  if (password.length < 8 || password.length > 128) {
    throw new Error('Admin password must contain 8–128 characters.');
  }

  const existing = await prisma.user.findFirst({
    where: {
      OR: [
        { email: { equals: email, mode: 'insensitive' } },
        { phone },
        { nationalId },
      ],
    },
  });

  if (existing) {
    throw new Error('Email, phone, or national ID already exists. No account created.');
  }

  const passwordHash = await hashPassword(password);

  const admin = await prisma.user.create({
    data: {
      fullName: fullName.trim(),
      email,
      phone: phone.trim(),
      nationalId: nationalId.trim(),
      passwordHash,
      role: UserRole.ADMIN,
    },
    select: {
      userId: true,
      email: true,
      role: true,
    },
  });

  console.log('Bootstrap admin created:', admin.email, admin.role);
}

main()
  .catch((error) => {
    console.error('Bootstrap admin failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
