import 'reflect-metadata';
import { AppDataSource } from '../../data-source';
import { User } from '../entities/User';
import { Category } from '../entities/Category';
import { Location } from '../entities/Location';
import { Service } from '../entities/Service';
import { UserInterest } from '../entities/UserInterest';
import * as bcrypt from 'bcryptjs';

type ServiceTypeKey = 'gym' | 'spa' | 'hair-salon' | 'nail-salon' | 'massage' | 'yoga';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

const CATEGORY_IMAGE_POOL: Record<ServiceTypeKey, string[]> = {
  gym: [
    'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=1200&h=800&fit=crop',
  ],
  spa: [
    'https://images.unsplash.com/photo-1544161515-81e2b6b773e6?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1605788541990-6726a3994d3b?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1573405328772-5251e812993f?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=1200&h=800&fit=crop',
  ],
  'hair-salon': [
    'https://images.unsplash.com/photo-1527799820374-dcf8d9d4a388?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1522337660859-02fbefca6192?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1503387762519-52582b1d6fb4?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1200&h=800&fit=crop',
  ],
  'nail-salon': [
    'https://images.unsplash.com/photo-1604654894610-df63bc536371?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1574144611937-0df059b5ef3e?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=1200&h=800&fit=crop',
  ],
  massage: [
    'https://images.unsplash.com/photo-1607619056574-7b8d3ee536b2?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1544161515-81e2b6b773e6?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1573405328772-5251e812993f?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1600881333470-73e8b9d89e4c?w=1200&h=800&fit=crop',
  ],
  yoga: [
    'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1552196881-acf003cd4165?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1588286840104-8957b019727f?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1200&h=800&fit=crop',
  ],
};

function uniqueStrings(values: string[]): string[] {
  return Array.from(new Set(values)).filter((value) => typeof value === 'string' && value.trim().length > 0);
}

function getCategoryImageSet(key: ServiceTypeKey, seed: number): { heroImage: string; gallery: string[] } {
  const pool = CATEGORY_IMAGE_POOL[key];
  const heroImage = pool[seed % pool.length];
  const gallery = uniqueStrings([
    pool[seed % pool.length],
    pool[(seed + 1) % pool.length],
    pool[(seed + 2) % pool.length],
    pool[(seed + 3) % pool.length],
  ]);

  return { heroImage, gallery };
}

async function seedDatabase() {
  try {
    await AppDataSource.initialize();
    console.log('✓ Database connected');

    await AppDataSource.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    await AppDataSource.query(`
      ALTER TABLE services
      ADD COLUMN IF NOT EXISTS "duration" integer NOT NULL DEFAULT 60;
    `);

    await AppDataSource.query(`
      ALTER TABLE services
      ADD COLUMN IF NOT EXISTS "businessId" uuid;
    `);

    await AppDataSource.query(`
      ALTER TABLE locations
      ADD COLUMN IF NOT EXISTS "ownerId" uuid;
    `);

    await AppDataSource.query(`
      ALTER TABLE businesses
      ADD COLUMN IF NOT EXISTS "imageUrl" varchar(500);
    `);

    await AppDataSource.query(`
      CREATE TABLE IF NOT EXISTS "businesses" (
        "id" uuid PRIMARY KEY,
        "ownerId" uuid NOT NULL,
        "name" varchar NOT NULL,
        "description" text,
        "category" varchar(50),
        "address" varchar NOT NULL,
        "city" varchar NOT NULL,
        "latitude" decimal(10,7),
        "longitude" decimal(10,7),
        "phone" varchar(50),
        "imageUrl" varchar(500),
        "locationId" uuid NOT NULL UNIQUE,
        "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);

    const userRepo = AppDataSource.getRepository(User);
    const categoryRepo = AppDataSource.getRepository(Category);
    const locationRepo = AppDataSource.getRepository(Location);
    const serviceRepo = AppDataSource.getRepository(Service);
    const userInterestRepo = AppDataSource.getRepository(UserInterest);

    const truncateIfExists = async (tableName: string) => {
      try {
        await AppDataSource.query(`TRUNCATE TABLE "${tableName}" CASCADE`);
      } catch {
        // ignore if table doesn't exist yet
      }
    };

    console.log('Clearing existing data...');
    await truncateIfExists('user_interests');
    await truncateIfExists('services');
    await truncateIfExists('businesses');
    await truncateIfExists('locations');
    await truncateIfExists('categories');
    await truncateIfExists('users');
    console.log('✓ Cleared existing data');

    console.log('\nCreating users and hashing passwords...');
    const hashedPassword = await bcrypt.hash('password123', 10);

    const users = await userRepo.save([
      { email: 'john@example.com', name: 'John Doe', password: hashedPassword },
      { email: 'alice@example.com', name: 'Alice Smith', password: hashedPassword },
      { email: 'bob@example.com', name: 'Bob Wilson', password: hashedPassword },
      { email: 'emma@example.com', name: 'Emma Brown', password: hashedPassword },
      { email: 'david@example.com', name: 'David Lee', password: hashedPassword },
    ]);

    const hashedAdminPassword = await bcrypt.hash('Admin123!', 10);
    await userRepo.save([
      {
        email: 'admin@telfresh.com',
        name: 'Admin',
        password: hashedAdminPassword,
        role: 'admin',
      },
      {
        email: 'admin2@telfresh.com',
        name: 'Admin User 2',
        password: hashedAdminPassword,
        role: 'admin',
      },
    ]);

    const ownerId = users[0].id;

    console.log('\nCreating categories...');
    const categories = await categoryRepo.save([
      { name: 'Sports & Fitness', description: 'Gyms, yoga classes, fitness coaching, sports clubs' },
      { name: 'Beauty & Wellness', description: 'Spa, skincare, massage therapy, relaxation services' },
      { name: 'Hair Salons', description: 'Professional haircuts and styling services' },
      { name: 'Nail Studios', description: 'Manicure, pedicure and nail art studios' },
      { name: 'Massage Therapy', description: 'Full-body and relaxation massage centers' },
      { name: 'Yoga & Mindfulness', description: 'Yoga studios and mindfulness sessions' },
    ]);

    const categoryByKey: Record<ServiceTypeKey, Category> = {
      gym: categories[0],
      spa: categories[1],
      'hair-salon': categories[2],
      'nail-salon': categories[3],
      massage: categories[4],
      yoga: categories[5],
    };

    console.log(`✓ Created ${categories.length} categories`);

    const serviceTypes: Array<{
      key: ServiceTypeKey;
      locationName: string;
      businessName: string;
      description: string;
      address: string;
      city: string;
      serviceNames: string[];
      packageNames: string[];
      staffNames: string[];
      staffRole: string;
      staffSpecialty: string[];
      priceStart: number;
      durationStart: number;
      workingOpen: string;
      workingClose: string;
    }> = [
      {
        key: 'gym',
        locationName: 'Peak Fitness UB',
        businessName: 'Peak Fitness UB',
        description: 'Modern fitness club with strength training, cardio, and personal coaching.',
        address: 'Sukhbaatar District, 1st Khoroo, Ulaanbaatar',
        city: 'Ulaanbaatar',
        serviceNames: [
          'Strength Training',
          'Cardio Conditioning',
          'Personal Training',
          'Functional Workout',
          'Core Bootcamp',
          'Weightlifting Session',
          'Group Fitness Class',
          'Body Composition Check',
          'HIIT Session',
          'Recovery Stretching',
        ],
        packageNames: [
          'Starter Pass',
          'Monthly Membership',
          'Quarterly Membership',
          'Personal Training Pack',
          'VIP Annual Membership',
          'Weekend Pass',
          'Corporate Fitness Plan',
          'Family Membership',
          'Recovery Package',
          'Elite Coaching Plan',
        ],
        staffNames: ['Anar', 'Temuulen', 'Batsuuri', 'Saraa', 'Odgerel', 'Munkhzul', 'Bold', 'Nomin', 'Ganbold', 'Ariunaa'],
        staffRole: 'Trainer',
        staffSpecialty: ['Strength Training', 'Cardio', 'Weight Loss'],
        priceStart: 50000,
        durationStart: 45,
        workingOpen: '06:00',
        workingClose: '22:00',
      },
      {
        key: 'spa',
        locationName: 'Lotus Serenity Spa',
        businessName: 'Lotus Serenity Spa',
        description: 'Relaxation spa offering wellness rituals, facials, and body treatments.',
        address: 'Khan-Uul District, 3rd Khoroo, Ulaanbaatar',
        city: 'Ulaanbaatar',
        serviceNames: [
          'Aromatherapy Massage',
          'Signature Facial',
          'Hot Stone Ritual',
          'Body Scrub Treatment',
          'Deep Relaxation Therapy',
          'Couples Spa Session',
          'Herbal Steam Therapy',
          'Wellness Bath',
          'Head & Neck Treatment',
          'Luxury Renewal Package',
        ],
        packageNames: [
          'Relaxation Session',
          'Signature Spa Pack',
          'Couples Ritual',
          'Facial Renewal Pack',
          'Wellness Day Pass',
          'Body Treatment Pack',
          'Steam & Massage Pack',
          'Premium Retreat',
          'Luxury Spa Gift',
          'Annual Spa Membership',
        ],
        staffNames: ['Enkhjargal', 'Tsetseg', 'Narantsetseg', 'Munkhbayar', 'Sarangerel', 'Gerelmaa', 'Sukhbaatar', 'Tuvshinjargal', 'Bilegt', 'Odontuya'],
        staffRole: 'Therapist',
        staffSpecialty: ['Relaxation', 'Facial Care', 'Body Treatment'],
        priceStart: 70000,
        durationStart: 60,
        workingOpen: '09:00',
        workingClose: '22:00',
      },
      {
        key: 'hair-salon',
        locationName: 'Chinggis Hair Studio',
        businessName: 'Chinggis Hair Studio',
        description: 'Professional hair salon for cuts, coloring, styling, and treatment.',
        address: 'Chingeltei District, 2nd Khoroo, Ulaanbaatar',
        city: 'Ulaanbaatar',
        serviceNames: [
          'Classic Haircut',
          'Beard Trim',
          'Hair Coloring',
          'Styling Session',
          'Keratin Treatment',
          'Blow Dry',
          'Scalp Treatment',
          'Wedding Styling',
          'Men’s Grooming',
          'Hair Spa',
        ],
        packageNames: [
          'Basic Cut',
          'Color & Style',
          'Bridal Hair Pack',
          'Premium Treatment',
          'Express Grooming',
          'Keratin Care',
          'Men’s Style Pack',
          'Salon Refresh',
          'VIP Styling',
          'Monthly Hair Care',
        ],
        staffNames: ['Sarnai', 'Khulan', 'Davaa', 'Tsolmon', 'Bolor', 'Naran', 'Oyuun', 'Mergen', 'Bayan', 'Munkh-Erdene'],
        staffRole: 'Stylist',
        staffSpecialty: ['Haircut', 'Coloring', 'Styling'],
        priceStart: 50000,
        durationStart: 45,
        workingOpen: '09:00',
        workingClose: '20:00',
      },
      {
        key: 'nail-salon',
        locationName: 'Velvet Nail Lounge',
        businessName: 'Velvet Nail Lounge',
        description: 'Nail care studio with manicure, pedicure, and creative nail art.',
        address: 'Bayanzurkh District, 4th Khoroo, Ulaanbaatar',
        city: 'Ulaanbaatar',
        serviceNames: [
          'Classic Manicure',
          'Gel Manicure',
          'Pedicure Care',
          'Nail Art Design',
          'Acrylic Set',
          'French Manicure',
          'Nail Repair',
          'Spa Pedicure',
          'Luxury Nail Package',
          'Bridal Nail Set',
        ],
        packageNames: [
          'Manicure Basics',
          'Gel Polish Pack',
          'Pedicure Pack',
          'Nail Art Pack',
          'Luxury Nails',
          'Quick Touch-Up',
          'Monthly Nail Care',
          'Event Nails',
          'Premium Nail Pack',
          'VIP Nail Membership',
        ],
        staffNames: ['Nomin', 'Bolormaa', 'Tsevegjav', 'Ariun', 'Munkhtuya', 'Selenge', 'Tuguldur', 'Oyun', 'Temuujin', 'Munkhbayar'],
        staffRole: 'Nail Artist',
        staffSpecialty: ['Manicure', 'Pedicure', 'Nail Art'],
        priceStart: 50000,
        durationStart: 40,
        workingOpen: '10:00',
        workingClose: '21:00',
      },
      {
        key: 'massage',
        locationName: 'Riverstone Massage Center',
        businessName: 'Riverstone Massage Center',
        description: 'Therapeutic massage center for relaxation, pain relief, and recovery.',
        address: 'Songino-Khairkhan District, 5th Khoroo, Ulaanbaatar',
        city: 'Ulaanbaatar',
        serviceNames: [
          'Full Body Massage',
          'Deep Tissue Therapy',
          'Sports Recovery',
          'Back & Shoulder Care',
          'Foot Reflexology',
          'Thai Stretch Session',
          'Aromatherapy Session',
          'Neck Release',
          'Recovery Massage',
          'Couples Treatment',
        ],
        packageNames: [
          'Relax Pack',
          'Recovery Pack',
          'Deep Tissue Pack',
          'Sports Pack',
          'Couples Pack',
          'Thai Therapy Pack',
          'Reflexology Pack',
          'Body Care Pack',
          'Premium Therapy',
          'Annual Recovery Plan',
        ],
        staffNames: ['Battulga', 'Munkhzul', 'Solongo', 'Sodgerel', 'Gantsogt', 'Anujin', 'Bat-Erdene', 'Tuguldur', 'Enkhtuya', 'Batmunkh'],
        staffRole: 'Therapist',
        staffSpecialty: ['Deep Tissue', 'Recovery', 'Relaxation'],
        priceStart: 60000,
        durationStart: 60,
        workingOpen: '09:00',
        workingClose: '22:00',
      },
      {
        key: 'yoga',
        locationName: 'Inner Flow Yoga Studio',
        businessName: 'Inner Flow Yoga Studio',
        description: 'Calm yoga studio with guided classes for beginners and advanced students.',
        address: 'Sukhbaatar District, 6th Khoroo, Ulaanbaatar',
        city: 'Ulaanbaatar',
        serviceNames: [
          'Beginner Yoga',
          'Vinyasa Flow',
          'Morning Stretch',
          'Power Yoga',
          'Breathing Class',
          'Meditation Session',
          'Flexibility Training',
          'Private Yoga',
          'Family Yoga',
          'Restorative Flow',
        ],
        packageNames: [
          'Intro Yoga Pack',
          'Monthly Yoga Pass',
          'Private Session Pack',
          'Flow Class Pack',
          'Meditation Pack',
          'Stretch & Restore',
          'Weekend Wellness',
          'Beginner Journey',
          'Premium Practice',
          'Annual Yoga Membership',
        ],
        staffNames: ['Oyun-Erdene', 'Munkh-Od', 'Sanchir', 'Naraa', 'Tsetsegmaa', 'Ariunbold', 'Erkhem', 'Munkhbayar', 'Enkhee', 'Gan-Erdene'],
        staffRole: 'Instructor',
        staffSpecialty: ['Yoga', 'Meditation', 'Breathing'],
        priceStart: 50000,
        durationStart: 60,
        workingOpen: '06:30',
        workingClose: '21:30',
      },
    ];

    console.log('\nCreating locations, businesses, and approved services...');
    for (const st of serviceTypes) {
      const location = await locationRepo.save({
        name: st.locationName,
        address: st.address,
        city: st.city,
        latitude: null,
        longitude: null,
        ownerId,
      });

      const imageSet = getCategoryImageSet(st.key, st.serviceNames.length);

      await AppDataSource.query(
        `
        INSERT INTO "businesses"
          ("id", "ownerId", "name", "description", "category", "address", "city", "latitude", "longitude", "phone", "imageUrl", "locationId")
        VALUES
          ($1, $2, $3, $4, $5, $6, $7, NULL, NULL, NULL, $8, $1)
        ON CONFLICT ("locationId") DO NOTHING
        `,
        [location.id, ownerId, st.businessName, st.description, st.key, st.address, st.city, imageSet.heroImage]
      );

      const category = categoryByKey[st.key];

      const servicesToInsert = Array.from({ length: 10 }).map((_, i) => {
        const price = st.priceStart + i * 5000;
        const duration = st.durationStart + (i % 4) * 15;
        const openHour = Number(st.workingOpen.slice(0, 2));
        const closeHour = Number(st.workingClose.slice(0, 2));
        const serviceImages = getCategoryImageSet(st.key, i);

        return {
          name: st.serviceNames[i] ?? `${st.locationName} Service ${i + 1}`,
          description: `${st.locationName} дээрх ${st.serviceNames[i] ?? `үйлчилгээ ${i + 1}`}.`,
          price: String(price),
          duration,
          categoryId: category.id,
          locationId: location.id,
          businessId: location.id,
          isApproved: true,
          photos: serviceImages.gallery,
          amenities: [],
          workingHours: {
            Monday: {
              open: `${pad2(openHour)}:${pad2((i % 2) * 30)}`,
              close: `${pad2(closeHour)}:${pad2(((i + 1) % 2) * 30)}`,
            },
          },
          packages: [
            {
              name: st.packageNames[i] ?? `${st.locationName} Pack ${i + 1}`,
              price,
              duration: `${duration} минут`,
            },
          ],
          staff: [
            {
              name: st.staffNames[i] ?? `${st.staffRole} ${i + 1}`,
              role: st.staffRole,
              experience: `${5 + i} жил`,
              image: serviceImages.heroImage,
              specialties: st.staffSpecialty,
              experienceYears: 5 + i,
            },
          ],
          gallery: serviceImages.gallery,
        } as Partial<Service>;
      });

      await serviceRepo.save(servicesToInsert);
      console.log(`✓ Inserted 10 services for ${st.key} (businessId/locationId: ${location.id})`);
    }

    console.log('\nSetting user interests...');
    const userInterests: Array<{ userId: string; categoryId: string }> = [
      { userId: users[0].id, categoryId: categoryByKey.gym.id },
      { userId: users[0].id, categoryId: categoryByKey.yoga.id },
      { userId: users[0].id, categoryId: categoryByKey.spa.id },
      { userId: users[1].id, categoryId: categoryByKey.spa.id },
      { userId: users[1].id, categoryId: categoryByKey['nail-salon'].id },
      { userId: users[2].id, categoryId: categoryByKey['hair-salon'].id },
      { userId: users[2].id, categoryId: categoryByKey.massage.id },
      { userId: users[3].id, categoryId: categoryByKey.gym.id },
      { userId: users[3].id, categoryId: categoryByKey.massage.id },
      { userId: users[3].id, categoryId: categoryByKey.spa.id },
      { userId: users[4].id, categoryId: categoryByKey.yoga.id },
      { userId: users[4].id, categoryId: categoryByKey['nail-salon'].id },
      { userId: users[4].id, categoryId: categoryByKey['hair-salon'].id },
    ];

    await userInterestRepo.save(userInterests);

    console.log('\n✅ Database seeding completed successfully!');
    console.log('\nSample Login Credentials:');
    console.log('  Email: john@example.com | Password: password123');
    console.log('  Email: alice@example.com | Password: password123');
    console.log('  Email: bob@example.com | Password: password123');
    console.log('  Email: emma@example.com | Password: password123');
    console.log('  Email: david@example.com | Password: password123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

seedDatabase();
