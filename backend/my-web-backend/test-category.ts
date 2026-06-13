import 'reflect-metadata';
import { AppDataSource } from './data-source';
import { Category } from './src/entities/Category';

async function testCategory() {
  try {
    console.log('Testing Category entity...');
    await AppDataSource.initialize();

    const categoryRepo = AppDataSource.getRepository(Category);
    console.log('Category repository created successfully');

    const testCategory = await categoryRepo.save({
      name: 'Test Category',
      description: 'Test description'
    });

    console.log('Category saved:', testCategory);
    process.exit(0);
  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

testCategory();