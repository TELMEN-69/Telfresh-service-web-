import 'reflect-metadata';
import * as bcrypt from 'bcryptjs';
import { AppDataSource } from '../../data-source';
import { User } from '../entities/User';

const ADMINS: Array<{
  email: string;
  password: string;
  name: string;
  role: 'admin';
}> = [
  {
    email: 'admin@telfresh.com',
    password: 'Admin123!',
    name: 'Admin',
    role: 'admin',
  },
  {
    email: 'admin2@telfresh.com',
    password: 'Admin123!',
    name: 'Admin User 2',
    role: 'admin',
  },
];

async function seedAdminUsers() {
  try {
    await AppDataSource.initialize();
    console.log('✓ Database connected');

    const userRepo = AppDataSource.getRepository(User);

    for (const admin of ADMINS) {
      const existing = await userRepo.findOne({
        where: { email: admin.email },
        select: ['id'],
      });

      if (existing) {
        console.log(`Admin user already exists. Skipping: ${admin.email}`);
        continue;
      }

      const passwordHash = await bcrypt.hash(admin.password, 10);

      await userRepo.save(
        userRepo.create({
          email: admin.email,
          name: admin.name,
          password: passwordHash,
          role: admin.role,
        })
      );

      console.log('✅ Admin user seeded successfully');
      console.log(`- email: ${admin.email}`);
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Admin seeding failed:', error);
    process.exit(1);
  }
}

seedAdminUsers();
