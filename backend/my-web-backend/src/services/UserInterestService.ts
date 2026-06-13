import { In } from 'typeorm';
import { AppDataSource } from '../../data-source';
import { User } from '../entities/User';
import { UserInterest } from '../entities/UserInterest';
import { Category } from '../entities/Category';

export interface UserInterestItem {
  id: string;
  categoryId: string;
  categoryName: string;
  category: Category;
  createdAt: Date;
}

export class UserInterestService {
  private userRepository = AppDataSource.getRepository(User);
  private userInterestRepository = AppDataSource.getRepository(UserInterest);
  private categoryRepository = AppDataSource.getRepository(Category);

  private normalizeCategoryIds(categoryIds: string[]): string[] {
    return Array.from(
      new Set(
        categoryIds
          .map((categoryId) => String(categoryId).trim())
          .filter((categoryId) => categoryId.length > 0)
      )
    );
  }

  private toInterestItem(interest: UserInterest): UserInterestItem {
    if (!interest.category) {
      throw new Error('Category relation is required');
    }

    return {
      id: interest.id,
      categoryId: interest.categoryId,
      categoryName: interest.category.name,
      category: interest.category,
      createdAt: interest.createdAt,
    };
  }

  async getUserInterests(userId: string): Promise<UserInterestItem[]> {
    const interests = await this.userInterestRepository.find({
      where: { userId },
      relations: ['category'],
      order: { createdAt: 'ASC' },
    });

    return interests.map((interest) => this.toInterestItem(interest));
  }

  async getUserInterestCategoryIds(userId: string): Promise<string[]> {
    const interests = await this.userInterestRepository.find({
      where: { userId },
      select: ['categoryId'],
    });

    return interests.map((interest) => interest.categoryId);
  }

  async setUserInterests(userId: string, categoryIds: string[]): Promise<UserInterestItem[]> {
    const user = await this.userRepository.findOne({ where: { id: userId }, select: ['id'] });
    if (!user) {
      throw new Error('User not found');
    }

    const normalizedCategoryIds = this.normalizeCategoryIds(categoryIds);

    if (normalizedCategoryIds.length === 0) {
      await this.userInterestRepository.delete({ userId });
      return [];
    }

    const categories = await this.categoryRepository.find({
      where: { id: In(normalizedCategoryIds) },
    });

    if (categories.length !== normalizedCategoryIds.length) {
      const foundIds = new Set(categories.map((category) => category.id));
      const invalidIds = normalizedCategoryIds.filter((categoryId) => !foundIds.has(categoryId));
      throw new Error(`Invalid category IDs: ${invalidIds.join(', ')}`);
    }

    await this.userInterestRepository.delete({ userId });

    const nextInterests = normalizedCategoryIds.map((categoryId) =>
      this.userInterestRepository.create({ userId, categoryId })
    );

    await this.userInterestRepository.save(nextInterests);

    return this.getUserInterests(userId);
  }

  async addInterest(userId: string, categoryId: string): Promise<UserInterestItem> {
    const user = await this.userRepository.findOne({ where: { id: userId }, select: ['id'] });
    if (!user) {
      throw new Error('User not found');
    }

    const category = await this.categoryRepository.findOne({ where: { id: categoryId } });
    if (!category) {
      throw new Error('Category not found');
    }

    const existingInterest = await this.userInterestRepository.findOne({
      where: { userId, categoryId },
      relations: ['category'],
    });

    if (existingInterest) {
      return this.toInterestItem(existingInterest);
    }

    const savedInterest = await this.userInterestRepository.save(
      this.userInterestRepository.create({ userId, categoryId })
    );

    const interest = await this.userInterestRepository.findOne({
      where: { id: savedInterest.id },
      relations: ['category'],
    });

    if (!interest) {
      throw new Error('Failed to load saved interest');
    }

    return this.toInterestItem(interest);
  }

  async removeInterest(userId: string, categoryId: string): Promise<void> {
    const result = await this.userInterestRepository.delete({
      userId,
      categoryId,
    });

    if (result.affected === 0) {
      throw new Error('Interest not found');
    }
  }
}
