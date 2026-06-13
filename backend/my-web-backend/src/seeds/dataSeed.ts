import 'reflect-metadata';
import { AppDataSource } from '../../data-source';
import { Category } from '../entities/Category';
import { Location } from '../entities/Location';
import { Service } from '../entities/Service';
import { Review } from '../entities/Review';
import { User } from '../entities/User';
import { v5 as uuidv5 } from 'uuid';
import * as bcrypt from 'bcryptjs';

/**
 * Deterministic UUIDs so we can re-run safely.
 *
 * We still re-query IDs by unique keys (categories.name, users.email, locations.name)
 * to remain correct if records already exist with different UUIDs.
 */
const NAMESPACE_UUID = '11111111-1111-1111-1111-111111111111';

function deterministicId(key: string): string {
  return uuidv5(key, NAMESPACE_UUID);
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function hashToInt(key: string): number {
  // Simple deterministic hash -> int (stable, not crypto-secure)
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function deterministicWorkingHours(key: string): string {
  const base = hashToInt(key);

  // Open: 08:00 - 11:45
  const openHour = 8 + (base % 4); // 8..11
  const openMinuteOptions = [0, 15, 30, 45];
  const openMinute = openMinuteOptions[(base >> 3) % openMinuteOptions.length];

  // Close: 17:00 - 22:45
  const closeHour = 17 + ((base >> 7) % 6); // 17..22
  const closeMinute = openMinuteOptions[(base >> 11) % openMinuteOptions.length];

  const openTotal = openHour * 60 + openMinute;
  let closeTotal = closeHour * 60 + closeMinute;

  // Ensure open < close; if not, push close forward up to 23:59.
  if (closeTotal <= openTotal) {
    closeTotal = Math.min(openTotal + 120, 23 * 60 + 59); // at least 2 hours window
  }

  const finalOpenHour = Math.floor(openTotal / 60);
  const finalOpenMinute = openTotal % 60;

  const finalCloseHour = Math.floor(closeTotal / 60);
  const finalCloseMinute = closeTotal % 60;

  const open = `${pad2(finalOpenHour)}:${pad2(finalOpenMinute)}`;
  const close = `${pad2(finalCloseHour)}:${pad2(finalCloseMinute)}`;

  // Frontend parses "HH:MM ... HH:MM"
  return `${open} - ${close}`;
}

function deterministicRating(key: string, min = 3, max = 5): number {
  const base = hashToInt(key);
  const span = max - min + 1;
  const value = min + (base % span);
  return Math.max(min, Math.min(max, value));
}

function deterministicPick<T>(key: string, items: T[]): T {
  const base = hashToInt(key);
  return items[base % items.length];
}

async function seedUsers(): Promise<{ reviewUserIds: string[] }> {
  // Create a fixed set of users so reviews have valid FK userId.
  // Use deterministic IDs, but after insert DO NOTHING we re-query by email for correctness.
  const adminEmail = 'admin@telfresh.com';
  const reviewEmails = [
    'reviewer1@telfresh.com',
    'reviewer2@telfresh.com',
    'reviewer3@telfresh.com',
    'reviewer4@telfresh.com',
    'reviewer5@telfresh.com',
    'reviewer6@telfresh.com',
    'reviewer7@telfresh.com',
    'reviewer8@telfresh.com',
    'reviewer9@telfresh.com',
    'reviewer10@telfresh.com',
  ];

  const allEmails = [adminEmail, ...reviewEmails];

  const hashedPassword = await bcrypt.hash('password123', 10);

  // Insert each user with deterministic id; ignore if email already exists.
  for (const email of allEmails) {
    const id = deterministicId(`user:${email}`);
    const name = email === adminEmail ? 'Admin' : `Reviewer ${Number(email.replace(/\D/g, '')) || 1}`;

    await AppDataSource.query(
      `
      INSERT INTO "users" ("id", "email", "name", "password", "role")
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT ("email") DO NOTHING
      `,
      [
        id,
        email,
        name,
        hashedPassword,
        (email === adminEmail ? 'admin' : 'user') as 'admin' | 'user',
      ]
    );
  }

  // Re-query by email to get the actual UUIDs (handles case where users already exist with different ids).
  const rows: Array<{ id: string; email: string }> = await AppDataSource.query(
    `SELECT "id", "email" FROM "users" WHERE "email" = ANY ($1::text[])`,
    [allEmails]
  );

  const idByEmail = new Map<string, string>();
  for (const row of rows) idByEmail.set(row.email, row.id);

  const reviewUserIds: string[] = reviewEmails.map((email) => {
    const id = idByEmail.get(email);
    if (!id) throw new Error(`Missing user after upsert for email: ${email}`);
    return id;
  });

  return { reviewUserIds };
}

function normalizeDistrictLabel(label: string): string {
  const normalized = label.trim();
  const districtMap: Record<string, string> = {
    'Sukhbaatar': 'Sukhbaatar District',
    'Khan-Uul': 'Khan-Uul District',
    'Bayanzurkh': 'Bayanzurkh District',
    'Chingeltei': 'Chingeltei District',
    'Songino-Khairkhan': 'Songino-Khairkhan District',
    'Bayangol': 'Bayangol District',
    'Nalaikh': 'Nalaikh District',
    'Bagakhangai': 'Bagakhangai District',
  };
  return districtMap[normalized] ?? `${normalized} District`;
}
