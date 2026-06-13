import { AppDataSource } from '../../data-source';
import { Service } from '../entities/Service';
import { Business } from '../entities/Business';
import { CustomerFollowing } from '../entities/CustomerFollowing';
import { ServiceApprovalNotification } from '../entities/ServiceApprovalNotification';
import { NotificationService } from './NotificationService';

export class ServiceApprovalNotificationService {
  private serviceRepository = AppDataSource.getRepository(Service);
  private businessRepository = AppDataSource.getRepository(Business);
  private customerFollowingRepository = AppDataSource.getRepository(CustomerFollowing);
  private notificationRepository = AppDataSource.getRepository(ServiceApprovalNotification);
  private genericNotificationService = new NotificationService();

  private async getBusinessIdForService(service: Service): Promise<string | null> {
    if (service.businessId) return service.businessId;

    // Backward compatibility: if businessId is null, resolve by service.locationId
    const business = await this.businessRepository.findOne({
      where: { locationId: service.locationId },
      select: ['id'],
    });

    return business?.id ?? null;
  }

  private async getFollowerCustomerIds(businessId: string): Promise<string[]> {
    const rows = (await this.customerFollowingRepository
      .createQueryBuilder('f')
      .select('f.customerId', 'customerId')
      .where('f.businessId = :businessId', { businessId })
      .getRawMany()) as Array<{ customerId: string }>;

    return rows.map((r) => r.customerId);
  }

  private buildTitleAndBody(service: Service, business: Business | null): { title: string; body: string } {
    const businessName = business?.name ? ` (${business.name})` : '';
    return {
      title: 'Үйлчилгээ батлагдлаа',
      body: `“${service.name}” үйлчилгээ батлагдлаа${businessName}.`,
    };
  }

  /**
   * Called after admin approves a service.
   * Creates notifications for all customers that follow the service's business.
   */
  async createNotificationsForApprovedService(serviceId: string): Promise<void> {
    const service = await this.serviceRepository.findOne({ where: { id: serviceId } });
    if (!service) return;

    const businessId = await this.getBusinessIdForService(service);
    if (!businessId) return;

    const followers = await this.getFollowerCustomerIds(businessId);
    if (followers.length === 0) return;

    const business = await this.businessRepository.findOne({
      where: { id: businessId },
      select: ['id', 'name'],
    });

    const { title, body } = this.buildTitleAndBody(service, business);

    const imageUrl =
      Array.isArray(service.photos) && service.photos.length > 0 ? service.photos[0] : null;

    const rows = followers.map((customerId) =>
      this.notificationRepository.create({
        customerId,
        businessId,
        serviceId,
        type: 'service_approved',
        title,
        body,
        imageUrl,
        isRead: false,
      })
    );

    await this.notificationRepository
      .createQueryBuilder()
      .insert()
      .into(ServiceApprovalNotification)
      .values(
        rows.map((n) => ({
          customerId: n.customerId,
          businessId: n.businessId,
          serviceId: n.serviceId,
          type: n.type,
          title: n.title,
          body: n.body,
          imageUrl: n.imageUrl ?? null,
          isRead: n.isRead,
          createdAt: n.createdAt ?? new Date(),
        }))
      )
      .orIgnore()
      .execute();

    await this.genericNotificationService.createNotifications(
      followers.map((customerId) => ({
        recipientId: customerId,
        type: 'service_approved',
        title,
        message: body,
        link: `/businesses/${businessId}`,
        businessId,
        serviceId,
        eventKey: `service_approved:${serviceId}:${customerId}`,
      }))
    );
  }

  async getMyNotifications(customerId: string): Promise<{ notifications: ServiceApprovalNotification[]; unreadCount: number }> {
    const notifications = await this.notificationRepository.find({
      where: { customerId },
      order: { createdAt: 'DESC' },
    });

    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return { notifications, unreadCount };
  }

  async markNotificationAsRead(customerId: string, notificationId: string): Promise<number> {
    const res = await this.notificationRepository.update(
      { id: notificationId, customerId, isRead: false },
      { isRead: true }
    );
    return res.affected ?? 0;
  }

  async markAllNotificationsAsRead(customerId: string): Promise<number> {
    const res = await this.notificationRepository.update(
      { customerId, isRead: false },
      { isRead: true }
    );
    return res.affected ?? 0;
  }
}
