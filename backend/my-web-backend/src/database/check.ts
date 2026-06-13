import 'reflect-metadata';
import { AppDataSource } from '../../data-source';

async function checkTables() {
  try {
    console.log('Checking database tables...');
    await AppDataSource.initialize();

    const queryRunner = AppDataSource.createQueryRunner();
    const tables = await queryRunner.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);

    console.log('Existing tables:', tables.map((t: any) => t.table_name));

    await queryRunner.release();
    process.exit(0);
  } catch (error) {
    console.error('❌ Check failed:', error);
    process.exit(1);
  }
}

checkTables();