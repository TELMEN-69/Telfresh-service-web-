export type Status = 'upcoming' | 'completed' | 'cancelled' | 'confirmed';
export type BookingEntityStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type CategoryKey = 'gym' | 'spa' | 'salon' | 'repair' | string;
export type Theme = 'dark' | 'light';
export type LanguageCode = 'mn';
export type UserRole = 'user' | 'businessman' | 'admin';

export type AdminRequestType = 'become_businessman' | 'report_service' | 'other';
export type AdminRequestStatus =
  | 'pending'
  | 'open'
  | 'answered'
  | 'resolved'
  | 'closed'
  | 'rejected'
  | 'approved';

export type SupportRequestType = 'support' | 'business_upgrade';

export interface AdminRequest {
  id: string;
  userId: string;
  user?: User;
  type: AdminRequestType;
  message: string;
  status: AdminRequestStatus;
  adminReply?: string | null;
  createdAt?: string | Date;
}

export type SupportRequestUserRole = 'user' | 'businessman' | 'admin';
export type SupportRequestCategory =
  | 'general'
  | 'booking'
  | 'business'
  | 'payment'
  | 'technical'
  | 'advertisement'
  | 'other';
export type SupportRequestStatus = 'open' | 'pending' | 'answered' | 'resolved' | 'closed' | 'approved' | 'rejected';
export type SupportRequestPriority = 'low' | 'normal' | 'high';

export interface SupportRequestUserRef {
  id: string;
  email: string;
  name: string;
  role: SupportRequestUserRole;
}

export interface SupportRequest {
  id: string;
  userId: string;
  userRole: SupportRequestUserRole;
  requestType: SupportRequestType;
  userName: string;
  userEmail: string;
  businessName?: string | null;
  businessCategory?: string | null;
  suggestedCategory?: string | null;
  phone?: string | null;
  businessEmail?: string | null;
  address?: string | null;
  description?: string | null;
  category: SupportRequestCategory;
  subject?: string | null;
  message: string;
  status: SupportRequestStatus | 'approved' | 'rejected';
  priority: SupportRequestPriority;
  adminReply?: string | null;
  adminId?: string | null;
  repliedAt?: string | Date | null;
  isReadByAdmin: boolean;
  isReadByUser: boolean;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  user?: SupportRequestUserRef;
  admin?: SupportRequestUserRef | null;
}

export interface SupportRequestListResponse {
  requests: SupportRequest[];
}

export interface SupportRequestResponse {
  request: SupportRequest;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export type CategoryStatus = 'active' | 'inactive';

export interface Category {
  id: string;
  name: string;
  slug?: string;
  description?: string | null;
  icon?: string | null;
  status?: CategoryStatus;
  isActive?: boolean;
  createdAt?: string | Date;
  serviceCount?: number;
}

export interface UserInterestItem {
  id: string;
  categoryId: string;
  category: Category;
  createdAt?: string | Date;
}

export interface Location {
  id: string;
  name: string;
  address: string;
  city: string;
  latitude?: number | null;
  longitude?: number | null;
  lat?: number | null;
  lng?: number | null;
  coordinates?: [number, number] | null;
  googleMapsUrl?: string | null;
  createdAt?: string | Date;
}

export interface BusinessLocation {
  address: string;
  city?: string;
  latitude?: number | null;
  longitude?: number | null;
  lat?: number | null;
  lng?: number | null;
  coordinates?: [number, number] | null;
  googleMapsUrl?: string | null;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  role: UserRole;
  isActive?: boolean;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface Review {
  id: string;
  userId: string;
  serviceId: string;
  rating: number;
  comment?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  user?: User;
}

export interface ServicePackage {
  name: string;
  price: number;
  duration: string;
  sessions?: string;
  includes?: string[];
}

export interface ServiceStaffMember {
  name: string;
  role: string;
  experience: string;
  image: string;
  specialties: string[];
  experienceYears?: number;
}

export interface ServiceSummary {
  id: string;
  name: string;
  title?: string;
  category?: string | Category;
  categoryId?: string;
  description?: string;
  price: number;
  duration: number;
  image?: string;
  thumbnail?: string;
  address?: string;
  location?: string;
  locationId?: string;
  businessId?: string;
  rating?: number;
  reviewsCount?: number;
  bookingCount?: number;
  status?: 'active' | 'inactive';
  isApproved?: boolean;
}

export interface ServiceDetail {
  id: string;
  name: string;
  title?: string;
  category?: string | Category;
  categoryId?: string;
  description?: string;
  price: number;
  duration: number;
  image?: string;
  thumbnail?: string;
  address?: string;
  location?: string | Location;
  locationId?: string;
  businessId?: string;
  rating?: number;
  reviewsCount?: number;
  bookingCount?: number;
  status?: 'active' | 'inactive';
  photos?: string[];
  amenities?: string[];
  workingHours?: string | Record<string, { open: string; close: string }>;
  gallery?: string[];
  employeesCount?: number;
  languages?: string[];
  lat?: number;
  lng?: number;
  website?: string;
  phone?: string;
  email?: string;
  packages?: ServicePackage[];
  staff?: ServiceStaffMember[];
  reviews?: Review[];
  isApproved?: boolean;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface ServiceBase {
  id: string;
  name: string;
  title?: string;
  description?: string;
  price: number;
  duration: number;
  image?: string;
  thumbnail?: string;
  address?: string;
  businessId?: string;
  rating?: number;
  reviewsCount?: number;
  bookingCount?: number;
  status?: 'active' | 'inactive';
}

export type Service = ServiceDetail;
export type BusinessService = ServiceSummary;

export interface Business {
  id: string;
  ownerId: string;
  name: string;
  description?: string | null;
  category: CategoryKey;
  address?: string;
  city?: string;
  phone?: string;
  imageUrl?: string | null;
  status?: 'active' | 'flagged' | 'inactive';

  // Business creation criteria
  employeesCount?: number | null;
  googleMapsUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  location?: BusinessLocation | null;

  services: ServiceSummary[];
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface PublicBusiness {
  id: string;
  ownerId: string;
  name: string;
  description?: string | null;
  category: CategoryKey;
  address?: string;
  city?: string;
  phone?: string;
  imageUrl?: string | null;
  employeesCount?: number | null;
  googleMapsUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  location?: BusinessLocation | null;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  serviceCount: number;
  ratingAvg?: number;
  reviewsCountTotal: number;
  thumbnail?: string;
}

export interface Booking {
  id: string;
  userId: string;
  serviceId: string;
  businessId?: string;
  bookingDate?: string | Date;
  date?: string;
  time?: string;
  customerName?: string;
  customerPhone?: string;
  customerNotes?: string;
  notes?: string;
  cancelReason?: string | null;
  status: BookingEntityStatus;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  user?: User;
  service?: ServiceSummary;
}

export interface BookingCreatePayload {
  serviceId: string;
  bookingDate: string;
  notes?: string;
}

export interface BookingReschedulePayload {
  bookingDate: string;
  notes?: string;
}

export interface BookingCancelPayload {
  reason?: string;
}

export interface AvailableSlotsResponse {
  serviceId: string;
  date: string;
  slotDurationMinutes: number;
  workingHours: { start: string; end: string } | null;
  slots: string[];
}

export interface ServiceDetailResponse {
  success: boolean;
  message?: string;
  data: {
    service: ServiceDetail;
  };
}

export interface BookingResponse {
  success: boolean;
  message?: string;
  data: {
    booking: Booking;
  };
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  data: {
    user: User;
    token: string;
  };
}

export interface ListResponse<T> {
  success: boolean;
  message?: string;
  data: {
    items: T[];
    count?: number;
  };
}

export type TeamPermissionRole =
  | 'workspace_owner'
  | 'manager'
  | 'employee'
  | 'no_access';

export type TeamDayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export interface TeamMember {
  id: string;
  businessId: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  permissionRole: TeamPermissionRole;
  status?: 'active' | 'inactive';
  assignedServices?: string[];
  avatar?: string | null;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface WorkShift {
  id: string;
  businessId: string;
  title: string;
  teamMemberId?: string | null;
  teamMemberName?: string | null;
  serviceId?: string | null;
  serviceName?: string | null;
  date: string | Date;
  dayOfWeek?: TeamDayOfWeek | string | null;
  weekStartDate?: string | Date | null;
  startTime: string;
  endTime: string;
  note?: string | null;
  status?: 'active' | 'inactive';
  totalHours?: number;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export type TeamMemberCreatePayload = {
  businessId: string;
  name: string;
  email: string;
  phone?: string | null;
  role?: string;
  status?: 'active' | 'inactive';
  assignedServices?: string[];
  permissionRole?: TeamPermissionRole;
  avatar?: string | null;
};

export type TeamMemberUpdatePayload = Partial<
  Omit<TeamMember, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>
>;

export interface WorkShiftCreatePayload {
  businessId: string;
  title: string;
  teamMemberId?: string | null;
  serviceId?: string | null;
  date: string | Date;
  startTime: string;
  endTime: string;
  note?: string | null;
  status?: 'active' | 'inactive';
}

export type WorkShiftUpdatePayload = Partial<
  Omit<WorkShift, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>
>;

export interface BusinessSegmentsCounts {
  newClients: number;
  recentClients: number;
  firstVisit: number;
  loyalClients: number;
  lapsedClients: number;
}

export type PromotionTargetSegment = 'all' | 'new' | 'loyal' | 'lapsed';
export type PromotionStatus = 'pending' | 'approved' | 'rejected' | 'active' | 'inactive' | 'archived' | 'expired';

export interface Promotion {
  id: string;
  businessId: string;
  serviceId?: string | null;
  ownerId?: string | null;
  createdBy?: string | null;
  createdByRole?: string | null;
  title: string;
  description: string;
  imageUrl?: string | null;
  redirectUrl?: string | null;
  targetUrl?: string | null;
  discountPercent?: number | null;
  budget?: string | number | null;
  startDate?: string | Date | null;
  endDate?: string | Date | null;
  validUntil: string | Date;
  targetSegments: PromotionTargetSegment[];
  createdAt?: string | Date;
  updatedAt?: string | Date;
  status: PromotionStatus;
  approvedBy?: string | null;
  approvedAt?: string | Date | null;
  rejectedBy?: string | null;
  rejectedAt?: string | Date | null;
  rejectionReason?: string | null;
  reviewedBy?: string | null;
  views?: number;
  clicks?: number;
  reachCount: number;
  targetLink?: string | null;
  rejectReason?: string | null;
}

export type PromotionNotificationType = 'promotion';

export interface PromotionNotification {
  id: string;
  customerId: string;
  businessId: string;
  promotionId: string;
  type: PromotionNotificationType;
  title: string;
  body: string;
  imageUrl?: string | null;
  isRead: boolean;
  createdAt: string | Date;
}

export interface PromotionsNotificationsMeResponse {
  notifications: PromotionNotification[];
  unreadCount: number;
}

export type AppNotificationType =
  | PromotionNotificationType
  | ServiceApprovalNotificationType
  | 'advertisement_pending_approval'
  | 'advertisement_approved'
  | 'advertisement_rejected'
  | 'promotion_pending_approval'
  | 'promotion_approved'
  | 'promotion_rejected'
  | 'booking_status_changed'
  | 'service_approval_requested'
  | 'service_approval_rejected'
  | 'business_upgrade_approved'
  | 'business_upgrade_rejected'
  | 'support_request_created'
  | 'support_request_answered'
  | 'new_service_from_followed_business'
  | 'new_promotion_from_followed_business'
  | 'new_ad_from_followed_business'
  | 'system';

export interface AppNotification {
  id: string;
  recipientId: string;
  actorId?: string | null;
  businessId?: string | null;
  serviceId?: string | null;
  advertisementId?: string | null;
  promotionId?: string | null;
  relatedEntityId?: string | null;
  type: AppNotificationType | string;
  title: string;
  message: string;
  link?: string | null;
  isRead: boolean;
  eventKey: string;
  createdAt: string | Date;
}

export interface NotificationsMeResponse {
  notifications: AppNotification[];
  unreadCount: number;
}

export type ServiceApprovalNotificationType = 'service_approved';

export interface ServiceApprovalNotification {
  id: string;
  customerId: string;
  businessId: string;
  serviceId: string;
  type: ServiceApprovalNotificationType;
  title: string;
  body: string;
  imageUrl?: string | null;
  isRead: boolean;
  createdAt: string | Date;
}

export interface ServiceApprovalsNotificationsMeResponse {
  notifications: ServiceApprovalNotification[];
  unreadCount: number;
}

export interface AdminBusinessStats {
  serviceCount: number;
  averageRating: number;
  reviewCount: number;
  bookingCount: number;
}

export interface AdminServicePlace {
  id: string;
  ownerId: string;
  name: string;
  description?: string | null;
  category?: string | null;
  address: string;
  city: string;
  phone?: string | null;
  status: 'active' | 'flagged' | 'inactive';
  employeesCount?: number | null;
  googleMapsUrl?: string | null;
  imageUrl?: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
  location?: {
    id: string;
    name: string;
    address: string;
    city: string;
    ownerId?: string | null;
  };
  stats: AdminBusinessStats;
}

export interface AdminAdvertisement {
  id: string;
  businessId?: string | null;
  title: string;
  description: string;
  imageUrl?: string | null;
  targetUrl?: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'inactive' | 'archived';
  viewsCount: number;
  createdBy?: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface AdminSetting {
  id: string;
  key: string;
  value: string;
  description?: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface AdminDashboardResponse {
  cards: {
    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
    totalBusinesses: number;
    flaggedBusinesses: number;
    totalServices: number;
    totalBookings: number;
    totalAdvertisements: number;
    pendingAdvertisements: number;
    totalSystemSettings: number;
    totalActivities: number;
  };
  userActivityByAction: Array<{ action: string; count: number }>;
  servicePlaceRatings: Array<{
    id: string;
    name: string;
    status: 'active' | 'flagged' | 'inactive';
    serviceCount: number;
    averageRating: number;
    reviewCount: number;
    bookingCount: number;
  }>;
  advertisementViews: Array<{
    id: string;
    title: string;
    status: 'pending' | 'approved' | 'rejected' | 'inactive' | 'archived';
    viewsCount: number;
    targetUrl?: string | null;
    updatedAt: string | Date;
  }>;
  bookingTrends: Array<{
    date: string;
    bookings: number;
    revenue: number;
  }>;
  topCategories: Array<{
    id: string;
    name: string;
    serviceCount: number;
    totalReviews: number;
    totalBookings: number;
    averageRating: number;
  }>;
}
