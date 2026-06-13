const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT),
  user: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE
});

async function fixUsersTable() {
  try {
    await client.connect();
    console.log('Connected to database');

    // Drop existing tables in correct order
    await client.query('DROP TABLE IF EXISTS "user_interests"');
    await client.query('DROP TABLE IF EXISTS "services"');
    await client.query('DROP TABLE IF EXISTS "categories"');
    await client.query('DROP TABLE IF EXISTS "users" CASCADE');
    console.log('Dropped existing tables');

    // Recreate users table with uuid
    await client.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "email" character varying NOT NULL,
        "name" character varying NOT NULL,
        "password" character varying NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"),
        CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
      )
    `);
    console.log('Recreated users table with uuid');

    // Recreate other tables
    await client.query(`
      CREATE TABLE "categories" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying NOT NULL,
        "description" text,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_4c88e956195bba85977da21b8f4" UNIQUE ("name"),
        CONSTRAINT "PK_4c88e956195bba85977da21b8f4" PRIMARY KEY ("id")
      )
    `);
    console.log('Created categories table');

    await client.query(`
      CREATE TABLE "services" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying NOT NULL,
        "description" text,
        "price" numeric(10,2),
        "categoryId" uuid NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_4c88e956195bba85977da21b8f5" PRIMARY KEY ("id")
      )
    `);
    console.log('Created services table');

    await client.query(`
      CREATE TABLE "user_interests" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "categoryId" uuid NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_user_category" UNIQUE ("userId", "categoryId"),
        CONSTRAINT "PK_user_interests" PRIMARY KEY ("id")
      )
    `);
    console.log('Created user_interests table');

    // Add foreign keys
    await client.query(`
      ALTER TABLE "services"
      ADD CONSTRAINT "FK_services_category"
      FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE CASCADE
    `);

    await client.query(`
      ALTER TABLE "user_interests"
      ADD CONSTRAINT "FK_user_interests_user"
      FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE
    `);

    await client.query(`
      ALTER TABLE "user_interests"
      ADD CONSTRAINT "FK_user_interests_category"
      FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE CASCADE
    `);

    console.log('All tables created successfully with proper uuid types!');
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.end();
  }
}

fixUsersTable();