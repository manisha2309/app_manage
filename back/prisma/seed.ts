import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create default admin user
  const hashedPassword = await bcrypt.hash('admin123', 10);
  
  const admin = await prisma.user.upsert({
    where: { email: 'admin@applicantsystem.com' },
    update: {},
    create: {
      email: 'admin@applicantsystem.com',
      password: hashedPassword,
      name: 'System Admin',
      role: 'ADMIN',
    },
  });

  console.log('✅ Created admin user:', admin.email);

  // Create default job posting
  const job = await prisma.job.upsert({
    where: { id: 'default-job-id' },
    update: {},
    create: {
      id: 'default-job-id',
      title: 'General Application',
      department: 'Various',
      location: 'Remote / Hybrid',
      type: 'FULL_TIME',
      shortDescription: 'General application pool for various positions',
      fullDescription: 'This is a general application form. Your application will be reviewed for suitable positions across departments.',
      requirements: {
        skills: [],
        experience: 'Any',
        education: 'Any',
      },
      isActive: true,
      createdById: admin.id,
    },
  });

  console.log('✅ Created default job:', job.title);

  // Create default interviewer
  const interviewer = await prisma.user.upsert({
    where: { email: 'interviewer@applicantsystem.com' },
    update: {},
    create: {
      email: 'interviewer@applicantsystem.com',
      password: hashedPassword,
      name: 'Default Interviewer',
      role: 'HR',
    },
  });

  console.log('✅ Created interviewer:', interviewer.email);

  console.log('🎉 Seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
