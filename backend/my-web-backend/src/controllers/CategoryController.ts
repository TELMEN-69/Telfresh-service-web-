import { Request, Response } from 'express';
import { ILike } from 'typeorm';
import { AppDataSource } from '../../data-source';
import { Category, CategoryStatus } from '../entities/Category';
import { Service } from '../entities/Service';

type CategoryPayload = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  status: CategoryStatus;
  isActive: boolean;
  createdAt: Date;
  serviceCount: number;
};

type CategoryInput = {
  name: string;
  description?: string | null;
  icon?: string | null;
  slug?: string | null;
  status?: CategoryStatus | null;
  isActive?: boolean | null;
};

/**
 * Category Controller
 * Handles HTTP requests for category management
 */
export class CategoryController {
  private getCategoryRepository() {
    return AppDataSource.getRepository(Category);
  }

  private getServiceRepository() {
    return AppDataSource.getRepository(Service);
  }

  private normalizeText(value: unknown): string {
    return typeof value === 'string' ? value.trim() : '';
  }

  private normalizeNullableText(value: unknown): string | null {
    const normalized = this.normalizeText(value);
    return normalized.length > 0 ? normalized : null;
  }

  private toSlug(value: string): string {
    return value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9а-яөүө\s-]/gi, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  private toBoolean(value: unknown, fallback: boolean): boolean {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase();
      if (['true', '1', 'yes', 'active'].includes(normalized)) return true;
      if (['false', '0', 'no', 'inactive'].includes(normalized)) return false;
    }
    return fallback;
  }

  private normalizeStatus(value: unknown, fallback: CategoryStatus = 'active'): CategoryStatus {
    if (value === 'inactive' || value === 'active') return value;
    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase();
      if (normalized === 'inactive') return 'inactive';
      if (normalized === 'active') return 'active';
    }
    return fallback;
  }

  private toCategoryPayload(category: Category & { serviceCount?: number }): CategoryPayload {
    const status = category.status ?? (category.isActive ? 'active' : 'inactive');

    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description ?? null,
      icon: category.icon ?? null,
      status,
      isActive: typeof category.isActive === 'boolean' ? category.isActive : status === 'active',
      createdAt: category.createdAt,
      serviceCount: Number(category.serviceCount ?? 0),
    };
  }

  private async getCategoryList(options?: { activeOnly?: boolean }) {
    const query = this.getCategoryRepository()
      .createQueryBuilder('category')
      .loadRelationCountAndMap('category.serviceCount', 'category.services');

    if (options?.activeOnly) {
      query.where('(category.status = :activeStatus OR category.isActive = true)', {
        activeStatus: 'active',
      });
    }

    return query.orderBy('category.name', 'ASC').getMany();
  }

  /**
   * Public categories for business/user forms
   * GET /api/categories
   */
  async getPublicCategories(req: Request, res: Response) {
    try {
      const categories = await this.getCategoryList({ activeOnly: true });
      const formattedCategories = categories.map((category) => this.toCategoryPayload(category));

      return res.status(200).json({
        success: true,
        message: `Found ${formattedCategories.length} categories`,
        data: {
          categories: formattedCategories,
        },
      });
    } catch (error: any) {
      console.error('Error fetching public categories:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch categories',
      });
    }
  }

  /**
   * Admin categories
   * GET /api/admin/categories
   */
  async getAdminCategories(req: Request, res: Response) {
    try {
      const categories = await this.getCategoryList();
      const formattedCategories = categories.map((category) => this.toCategoryPayload(category));

      return res.status(200).json({
        success: true,
        message: `Found ${formattedCategories.length} categories`,
        data: {
          categories: formattedCategories,
        },
      });
    } catch (error: any) {
      console.error('Error fetching admin categories:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch categories',
      });
    }
  }

  /**
   * Get category by ID
   * GET /api/categories/:id
   */
  async getCategoryById(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const category = await this.getCategoryRepository()
        .createQueryBuilder('category')
        .loadRelationCountAndMap('category.serviceCount', 'category.services')
        .where('category.id = :id', { id })
        .getOne();

      if (!category) {
        return res.status(404).json({
          success: false,
          message: 'Category not found',
        });
      }

      return res.status(200).json({
        success: true,
        data: {
          category: this.toCategoryPayload(category),
        },
      });
    } catch (error: any) {
      console.error('Error fetching category:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch category',
      });
    }
  }

  /**
   * Create a new category
   * POST /api/admin/categories
   */
  async createCategory(req: Request, res: Response) {
    try {
      const name = this.normalizeText(req.body?.name);
      const description = this.normalizeNullableText(req.body?.description);
      const icon = this.normalizeNullableText(req.body?.icon);
      const requestedSlug = this.normalizeNullableText(req.body?.slug);
      const status = this.normalizeStatus(req.body?.status, 'active');
      const isActive = this.toBoolean(req.body?.isActive, status === 'active');
      const slug = requestedSlug || this.toSlug(name);

      if (!name) {
        return res.status(400).json({
          success: false,
          message: 'Category name is required',
        });
      }

      if (!slug) {
        return res.status(400).json({
          success: false,
          message: 'Category slug is required',
        });
      }

      const existing = await this.getCategoryRepository().findOne({
        where: [{ name: ILike(name) }, { slug: ILike(slug) }],
      });

      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'Category with this name already exists',
        });
      }

      const category = this.getCategoryRepository().create({
        name,
        slug,
        description,
        icon,
        status,
        isActive,
      });

      const saved = await this.getCategoryRepository().save(category);

      return res.status(201).json({
        success: true,
        message: 'Category created successfully',
        data: {
          category: this.toCategoryPayload({ ...saved, serviceCount: 0 }),
        },
      });
    } catch (error: any) {
      console.error('Error creating category:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to create category',
      });
    }
  }

  /**
   * Update an existing category
   * PUT /api/admin/categories/:id
   */
  async updateCategory(req: Request, res: Response) {
    try {
      const { id } = req.params;
      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'Category ID is required',
        });
      }

      const category = await this.getCategoryRepository().findOne({
        where: { id },
      });

      if (!category) {
        return res.status(404).json({
          success: false,
          message: 'Category not found',
        });
      }

      const nextName = this.normalizeText(req.body?.name);
      const nextDescription = this.normalizeNullableText(req.body?.description);
      const nextIcon = this.normalizeNullableText(req.body?.icon);
      const nextSlug = this.normalizeNullableText(req.body?.slug);
      const nextStatus = this.normalizeStatus(req.body?.status, category.status ?? 'active');
      const nextIsActive = this.toBoolean(
        req.body?.isActive,
        nextStatus === 'active' ? true : category.isActive
      );

      if (!nextName) {
        return res.status(400).json({
          success: false,
          message: 'Category name is required',
        });
      }

      const slug = nextSlug || this.toSlug(nextName);
      if (!slug) {
        return res.status(400).json({
          success: false,
          message: 'Category slug is required',
        });
      }

      const existing = await this.getCategoryRepository().findOne({
        where: [{ name: ILike(nextName) }, { slug: ILike(slug) }],
      });

      if (existing && existing.id !== id) {
        return res.status(409).json({
          success: false,
          message: 'Category with this name already exists',
        });
      }

      category.name = nextName;
      category.slug = slug;
      category.status = nextStatus;
      category.isActive = nextIsActive;

      if (req.body && Object.prototype.hasOwnProperty.call(req.body, 'description')) {
        category.description = nextDescription;
      }

      if (req.body && Object.prototype.hasOwnProperty.call(req.body, 'icon')) {
        category.icon = nextIcon;
      }

      const saved = await this.getCategoryRepository().save(category);

      return res.status(200).json({
        success: true,
        message: 'Category updated successfully',
        data: {
          category: this.toCategoryPayload({ ...saved, serviceCount: saved.services?.length ?? 0 }),
        },
      });
    } catch (error: any) {
      console.error('Error updating category:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to update category',
      });
    }
  }

  /**
   * Delete a category
   * DELETE /api/admin/categories/:id
   */
  async deleteCategory(req: Request, res: Response) {
    try {
      const { id } = req.params;
      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'Category ID is required',
        });
      }

      const category = await this.getCategoryRepository().findOne({
        where: { id },
      });

      if (!category) {
        return res.status(404).json({
          success: false,
          message: 'Category not found',
        });
      }

      const serviceCount = await this.getServiceRepository().count({
        where: { categoryId: id },
      });

      if (serviceCount > 0) {
        return res.status(409).json({
          success: false,
          message: 'Cannot delete category with services',
        });
      }

      await this.getCategoryRepository().delete({ id });

      return res.status(200).json({
        success: true,
        message: 'Category deleted successfully',
      });
    } catch (error: any) {
      console.error('Error deleting category:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to delete category',
      });
    }
  }
}
