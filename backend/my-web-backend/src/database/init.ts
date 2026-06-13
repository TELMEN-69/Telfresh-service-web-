import 'reflect-metadata';
import { AppDataSource } from '../../data-source';

async function initDatabase() {
  try {
    console.log('Initializing database...');
    await AppDataSource.initialize();
    console.log('✓ Database initialized successfully');
    console.log('Tables should now exist');
    process.exit(0);
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  }
}

initDatabase();