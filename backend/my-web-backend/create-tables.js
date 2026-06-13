const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT),
  user: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE
});

async function createTables() {
  try {
    await client.connect();
    console.log('Connected to database');

    // Create categories table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "categories" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying NOT NULL,
        "description" text,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_4c88e956195bba85977da21b8f4" UNIQUE ("name"),
        CONSTRAINT "PK_4c88e956195bba85977da21b8f4" PRIMARY KEY ("id")
      )
    `);
    console.log('Created categories table');

    // Create services table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "services" (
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

    // Create user_interests table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "user_interests" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "categoryId" uuid NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_user_category" UNIQUE ("userId", "categoryId"),
        CONSTRAINT "PK_user_interests" PRIMARY KEY ("id")
      )
    `);
    console.log('Created user_interests table');

    // Add foreign key constraints
    await client.query(`
      ALTER TABLE "services"
      ADD CONSTRAINT "FK_services_category"
      FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    console.log('Added services foreign key');

    await client.query(`
      ALTER TABLE "user_interests"
      ADD CONSTRAINT "FK_user_interests_user"
      FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    console.log('Added user_interests user foreign key');

    await client.query(`
      ALTER TABLE "user_interests"
      ADD CONSTRAINT "FK_user_interests_category"
      FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    console.log('Added user_interests category foreign key');

    console.log('All tables created successfully!');
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.end();
  }
}

createTables();