const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  const adminHash = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@pristineforests.com' },
    update: {},
    create: {
      fullName: 'Aditya Raj',
      email: 'admin@pristineforests.com',
      passwordHash: adminHash,
      role: 'ADMIN',
    },
  });
  console.log('✅ Admin user:', admin.email);

  const departments = ['Engineering', 'Marketing', 'Sales', 'Operations', 'Design', 'CSE'];
  for (const name of departments) {
    await prisma.department.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }
  console.log('✅ Departments created');

  console.log('\n🎉 Seeding complete!');
  console.log('Admin login: admin@pristineforests.com / admin123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());