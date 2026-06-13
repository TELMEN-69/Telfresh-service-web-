const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT),
  user: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE
});

async function updateSchema() {
  try {
    await client.connect();
    console.log('Connected to database');

    // Add role column to users table
    await client.query(`
      ALTER TABLE "users"
      ADD COLUMN IF NOT EXISTS "role" character varying NOT NULL DEFAULT 'user'
    `);
    console.log('Added role column to users table');

    // Add isApproved column to services table
    await client.query(`
      ALTER TABLE "services"
      ADD COLUMN IF NOT EXISTS "isApproved" boolean NOT NULL DEFAULT false
    `);
    console.log('Added isApproved column to services table');

    console.log('Schema updated successfully');
  } catch (error) {
    console.error('Error updating schema:', error);
  } finally {
    await client.end();
  }
}

updateSchema();