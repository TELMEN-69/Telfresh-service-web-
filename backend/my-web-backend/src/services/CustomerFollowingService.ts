import { AppDataSource } from '../../data-source';
import { CustomerFollowing } from '../entities/CustomerFollowing';
import { Business } from '../entities/Business';
import { User } from '../entities/User';

export class CustomerFollowingService {
  private customerFollowingRepository = AppDataSource.getRepository(CustomerFollowing);
  private businessRepository = AppDataSource.getRepository(Business);
  private userRepository = AppDataSource.getRepository(User);

  private async assertCustomerOrThrow(userId: string): Promise<{ email?: string | null }> {
    const user = await this.userRepository.findOne({ where: { id: userId }, select: ['id', 'email', 'role'] });
    if (!user) {
      const err: Error & { status?: number } = new Error('User not found');
      err.status = 401;
      throw err;
    }
    if (user.role !== 'user') {
      const err: Error & { status?: number } = new Error('Access denied. Only customers can follow businesses.');
      err.status = 403;
      throw err;
    }
    return { email: user.email };
  }

  /**
   * Accept both:
   * - legacy: business.locationId (used in some existing links)
   * - current: business.id
   */
  private async resolveBusinessOrThrow(businessIdOrLocationId: string): Promise<Business> {
    const business = await this.businessRepository.findOne({
      where: [{ id: businessIdOrLocationId }, { locationId: businessIdOrLocationId }],
      select: ['id', 'locationId'],
    });

    if (!business) {
      const err: Error & { status?: number } = new Error('Business not found');
      err.status = 404;
      throw err;
    }

    return business;
  }

  async followBusiness(customerId: string, businessIdOrLocationId: string): Promise<CustomerFollowing> {
    await this.assertCustomerOrThrow(customerId);

    const business = await this.resolveBusinessOrThrow(businessIdOrLocationId);

    const existing = await this.customerFollowingRepository.findOne({
      where: { customerId, businessId: business.id },
    });

    if (existing) return existing;

    const created = this.customerFollowingRepository.create({ customerId, businessId: business.id });
    return this.customerFollowingRepository.save(created);
  }

  async unfollowBusiness(customerId: string, businessIdOrLocationId: string): Promise<void> {
    await this.assertCustomerOrThrow(customerId);

    const business = await this.resolveBusinessOrThrow(businessIdOrLocationId);

    await this.customerFollowingRepository.delete({ customerId, businessId: business.id });
  }

  async isFollowing(customerId: string, businessIdOrLocationId: string): Promise<boolean> {
    const business = await this.resolveBusinessOrThrow(businessIdOrLocationId);

    const existing = await this.customerFollowingRepository.findOne({
      where: { customerId, businessId: business.id },
    });
    return !!existing;
  }
}
