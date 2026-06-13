const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT),
  user: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE
});

async function addMissingTables() {
  try {
    await client.connect();
    console.log('Connected to database');

    // Create locations table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "locations" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying NOT NULL,
        "address" text,
        "city" character varying NOT NULL DEFAULT 'Ulaanbaatar',
        "latitude" numeric(10,8),
        "longitude" numeric(11,8),
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_locations" PRIMARY KEY ("id")
      )
    `);
    console.log('Created locations table');

    // Create user_activity table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "user_activity" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "action" character varying NOT NULL,
        "entityId" uuid,
        "entityType" character varying,
        "metadata" jsonb,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_user_activity" PRIMARY KEY ("id")
      )
    `);
    console.log('Created user_activity table');

    // Create reviews table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "reviews" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "serviceId" uuid NOT NULL,
        "rating" integer NOT NULL,
        "comment" text,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_reviews" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_reviews_rating" CHECK ("rating" >= 1 AND "rating" <= 5)
      )
    `);
    console.log('Created reviews table');

    // Create favorites table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "favorites" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "serviceId" uuid NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_favorites" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_user_service_favorite" UNIQUE ("userId", "serviceId")
      )
    `);
    console.log('Created favorites table');

    // Create bookings table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "bookings" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "serviceId" uuid NOT NULL,
        "businessId" uuid,
        "date" date NOT NULL,
        "time" character varying NOT NULL,
        "customerName" character varying NOT NULL,
        "customerPhone" character varying,
        "customerEmail" character varying,
        "customerNotes" text,
        "status" character varying NOT NULL DEFAULT 'confirmed',
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_bookings" PRIMARY KEY ("id")
      )
    `);
    console.log('Created bookings table');

    // Create recommendation_logs table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "recommendation_logs" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "serviceId" uuid NOT NULL,
        "score" numeric(5,2) NOT NULL,
        "scoreBreakdown" jsonb,
        "reason" text,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_recommendation_logs" PRIMARY KEY ("id")
      )
    `);
    console.log('Created recommendation_logs table');

    // Add locationId to services table if it doesn't exist
    try {
      await client.query(`
        ALTER TABLE "services"
        ADD COLUMN IF NOT EXISTS "locationId" uuid
      `);
      console.log('Added locationId column to services');
    } catch (error) {
      console.log('locationId column already exists or error:', error.message);
    }

    // Add foreign keys
    try {
      await client.query(`
        ALTER TABLE "user_activity"
        ADD CONSTRAINT "FK_user_activity_user"
        FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE
      `);
    } catch (error) {
      console.log('FK_user_activity_user already exists');
    }

    try {
      await client.query(`
        ALTER TABLE "reviews"
        ADD CONSTRAINT "FK_reviews_user"
        FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE,
        ADD CONSTRAINT "FK_reviews_service"
        FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE CASCADE
      `);
    } catch (error) {
      console.log('Review foreign keys already exist');
    }

    try {
      await client.query(`
        ALTER TABLE "favorites"
        ADD CONSTRAINT "FK_favorites_user"
        FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE,
        ADD CONSTRAINT "FK_favorites_service"
        FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE CASCADE
      `);
    } catch (error) {
      console.log('Favorite foreign keys already exist');
    }

    try {
      await client.query(`
        ALTER TABLE "bookings"
        ADD CONSTRAINT "FK_bookings_user"
        FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE,
        ADD CONSTRAINT "FK_bookings_service"
        FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE CASCADE
      `);
    } catch (error) {
      console.log('Booking foreign keys already exist');
    }

    try {
      await client.query(`
        ALTER TABLE "services"
        ADD CONSTRAINT "FK_services_location"
        FOREIGN KEY ("locationId") REFERENCES "locations"("id") ON DELETE SET NULL
      `);
    } catch (error) {
      console.log('FK_services_location already exists');
    }

    console.log('All missing tables created successfully!');
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.end();
  }
}

addMissingTables();