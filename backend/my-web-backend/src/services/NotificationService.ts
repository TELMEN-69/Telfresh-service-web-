import { AppDataSource } from '../../data-source';
import { Notification, NotificationType } from '../entities/Notification';

export type CreateNotificationInput = {
  recipientId: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string | null;
  actorId?: string | null;
  businessId?: string | null;
  serviceId?: string | null;
  advertisementId?: string | null;
  promotionId?: string | null;
  eventKey: string;
};

export class NotificationService {
  private get notificationRepository() {
    return AppDataSource.getRepository(Notification);
  }

  async createNotification(input: CreateNotificationInput): Promise<void> {
    await this.notificationRepository
      .createQueryBuilder()
      .insert()
      .into(Notification)
      .values({
        recipientId: input.recipientId,
        actorId: input.actorId ?? null,
        businessId: input.businessId ?? null,
        serviceId: input.serviceId ?? null,
        advertisementId: input.advertisementId ?? null,
        promotionId: input.promotionId ?? null,
        type: input.type,
        title: input.title,
        message: input.message,
        link: input.link ?? null,
        isRead: false,
        eventKey: input.eventKey,
      })
      .orIgnore()
      .execute();
  }

  async createNotifications(inputs: CreateNotificationInput[]): Promise<void> {
    if (inputs.length === 0) return;

    await this.notificationRepository
      .createQueryBuilder()
      .insert()
      .into(Notification)
      .values(
        inputs.map((input) => ({
          recipientId: input.recipientId,
          actorId: input.actorId ?? null,
          businessId: input.businessId ?? null,
          serviceId: input.serviceId ?? null,
          advertisementId: input.advertisementId ?? null,
          promotionId: input.promotionId ?? null,
          type: input.type,
          title: input.title,
          message: input.message,
          link: input.link ?? null,
          isRead: false,
          eventKey: input.eventKey,
        }))
      )
      .orIgnore()
      .execute();
  }

  async getMyNotifications(recipientId: string): Promise<{ notifications: Notification[]; unreadCount: number }> {
    const notifications = await this.notificationRepository.find({
      where: { recipientId },
      order: { createdAt: 'DESC' },
    });

    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return { notifications, unreadCount };
  }

  async getUnreadCount(recipientId: string): Promise<number> {
    return this.notificationRepository.count({
      where: { recipientId, isRead: false },
    });
  }

  async markNotificationAsRead(recipientId: string, notificationId: string): Promise<number> {
    const res = await this.notificationRepository.update(
      { id: notificationId, recipientId, isRead: false },
      { isRead: true }
    );

    return res.affected ?? 0;
  }

  async markAllNotificationsAsRead(recipientId: string): Promise<number> {
    const res = await this.notificationRepository.update(
      { recipientId, isRead: false },
      { isRead: true }
    );

    return res.affected ?? 0;
  }

  async deleteNotification(recipientId: string, notificationId: string): Promise<number> {
    const res = await this.notificationRepository.delete({ id: notificationId, recipientId });
    return res.affected ?? 0;
  }
}
