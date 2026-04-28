export interface User {
  id: number;
  username: string;
  name: string;
  role: 'admin' | 'finance' | 'property' | 'tenant';
  phone?: string;
  email?: string;
  tenantId?: number;
  status: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginResponse {
  message: string;
  token: string;
  user: User;
}

export interface Building {
  id: number;
  name: string;
  address?: string;
  totalFloors: number;
  totalUnits?: number;
  buildingType?: string;
  builtYear?: number;
  description?: string;
  status: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Floor {
  id: number;
  buildingId: number;
  floorNumber: number;
  floorName?: string;
  totalUnits?: number;
  availableUnits?: number;
  totalArea?: number;
  description?: string;
  status: number;
  building?: Building;
  createdAt?: string;
  updatedAt?: string;
}

export interface Unit {
  id: number;
  buildingId: number;
  floorId: number;
  unitNumber: string;
  area?: number;
  unitType?: string;
  rentPerSqm?: number;
  monthlyRent?: number;
  status: 'vacant' | 'occupied' | 'reserved' | 'maintenance';
  description?: string;
  unitBuilding?: Building;
  floor?: Floor;
  createdAt?: string;
  updatedAt?: string;
}

export interface Tenant {
  id: number;
  companyName: string;
  contactPerson: string;
  phone?: string;
  email?: string;
  businessLicense?: string;
  industry?: string;
  address?: string;
  status: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface LeaseContract {
  id: number;
  contractNo: string;
  tenantId: number;
  unitId: number;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  deposit?: number;
  paymentMethod?: string;
  paymentDays?: number;
  status: 'pending' | 'active' | 'expired' | 'terminated' | 'renewed';
  description?: string;
  tenant?: Tenant;
  unit?: Unit & { unitBuilding?: Building; floor?: Floor };
  createdAt?: string;
  updatedAt?: string;
}

export interface Bill {
  id: number;
  billNo: string;
  contractId: number;
  tenantId: number;
  billType: 'rent' | 'property_fee' | 'other';
  billPeriod?: string;
  billDate: string;
  dueDate: string;
  amount: number;
  paidAmount?: number;
  unpaidAmount?: number;
  status: 'unpaid' | 'partial_paid' | 'paid' | 'overdue';
  description?: string;
  billTenant?: Tenant;
  contract?: LeaseContract;
  payments?: Payment[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Payment {
  id: number;
  paymentNo: string;
  billId: number;
  contractId?: number;
  tenantId: number;
  paymentDate: string;
  amount: number;
  paymentMethod?: string;
  transactionNo?: string;
  operatorId?: number;
  status: number;
  remark?: string;
  paymentTenant?: Tenant;
  bill?: Bill;
  invoices?: Invoice[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Invoice {
  id: number;
  invoiceNo: string;
  paymentId?: number;
  billId?: number;
  tenantId: number;
  invoiceType: 'special' | 'normal';
  invoiceAmount: number;
  taxAmount?: number;
  invoiceDate: string;
  invoiceTitle: string;
  taxNo?: string;
  addressPhone?: string;
  bankAccount?: string;
  items?: string;
  status: number;
  operatorId?: number;
  remark?: string;
  invoiceTenant?: Tenant;
  payment?: Payment;
  createdAt?: string;
  updatedAt?: string;
}

export interface WorkOrder {
  id: number;
  orderNo: string;
  orderType: 'repair' | 'cleaning' | 'other';
  unitId?: number;
  tenantId?: number;
  contactPerson?: string;
  contactPhone?: string;
  title: string;
  description?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'assigned' | 'processing' | 'completed' | 'cancelled';
  reporterId?: number;
  assigneeId?: number;
  estimatedTime?: number;
  dueDate?: string;
  completedDate?: string;
  result?: string;
  cost?: number;
  orderTenant?: Tenant;
  orderUnit?: Unit & { unitBuilding?: Building; floor?: Floor };
  reporter?: User;
  assignee?: User;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

export interface PaginationResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface DashboardStats {
  assets: {
    totalBuildings: number;
    totalFloors: number;
    totalUnits: number;
    occupiedUnits: number;
    vacantUnits: number;
    vacancyRate: number;
  };
  tenants: {
    totalTenants: number;
    activeContracts: number;
  };
  finance: {
    currentMonthBills: number;
    currentMonthPayments: number;
    totalArrears: number;
  };
  workOrders: {
    pending: number;
    processing: number;
  };
}

export interface RentTrendItem {
  month: string;
  period: string;
  billAmount: number;
  paymentAmount: number;
}

export interface BuildingOccupancy {
  id: number;
  name: string;
  totalFloors: number;
  totalUnits: number;
  occupiedUnits: number;
  vacantUnits: number;
  occupancyRate: number;
}

export interface UnitStatusDistribution {
  status: string;
  name: string;
  color: string;
  count: number;
}

// ==================== 停车管理类型 ====================

export interface ParkingSpace {
  id: number;
  buildingId: number;
  spaceNo: string;
  spaceType: 'indoor' | 'outdoor' | 'underground' | 'mechanical';
  location?: string;
  area?: number;
  monthlyFee: number;
  tempFeePerHour: number;
  tempFreeMinutes?: number;
  tempMaxDailyFee?: number;
  status: 'vacant' | 'occupied_monthly' | 'occupied_temp' | 'maintenance' | 'reserved';
  description?: string;
  spaceBuilding?: Building;
  parkingLeases?: ParkingLease[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ParkingLease {
  id: number;
  leaseNo: string;
  parkingSpaceId: number;
  tenantId: number;
  plateNumber: string;
  plateNumbers?: string[];
  startDate: string;
  endDate: string;
  monthlyFee: number;
  paymentMethod: 'monthly' | 'quarterly' | 'yearly';
  status: 'active' | 'expired' | 'terminated' | 'pending';
  description?: string;
  parkingSpace?: ParkingSpace & { spaceBuilding?: Building };
  leaseTenant?: Tenant;
  createdAt?: string;
  updatedAt?: string;
}

export interface ParkingTempRecord {
  id: number;
  recordNo: string;
  parkingSpaceId?: number;
  plateNumber: string;
  enterTime: string;
  exitTime?: string;
  enterOperatorId?: number;
  exitOperatorId?: number;
  freeMinutes?: number;
  feePerHour: number;
  maxDailyFee?: number;
  totalMinutes?: number;
  chargeableMinutes?: number;
  totalAmount?: number;
  discountAmount?: number;
  actualAmount?: number;
  paidAmount?: number;
  paymentMethod?: 'qr_code' | 'cash' | 'card' | 'monthly' | 'free';
  paymentTime?: string;
  qrCodeData?: string;
  qrCodeExpireTime?: string;
  status: 'parking' | 'pending_payment' | 'paid' | 'exited' | 'cancelled';
  description?: string;
  parkingSpace?: ParkingSpace & { spaceBuilding?: Building };
  createdAt?: string;
  updatedAt?: string;
}

export interface ParkingStats {
  totalSpaces: number;
  vacantSpaces: number;
  monthlySpaces: number;
  tempSpaces: number;
  occupancyRate: number;
  activeLeases: number;
  parkingNow: number;
  pendingPayment: number;
  todayIncome: number;
  statusDistribution: {
    vacant: number;
    monthly: number;
    temp: number;
  };
}

// ==================== 能耗管理类型 ====================

export interface EnergyMeter {
  id: number;
  meterNo: string;
  meterType: 'electricity' | 'water' | 'gas';
  unitId: number;
  tenantId?: number;
  location?: string;
  initialReading: number;
  currentReading: number;
  multiplier: number;
  installDate?: string;
  lastCheckDate?: string;
  nextCheckDate?: string;
  rateType: 'flat' | 'tiered' | 'time_of_use';
  flatRate?: number;
  tieredRateId?: number;
  unit: string;
  status: 'active' | 'inactive' | 'maintenance' | 'replaced';
  description?: string;
  meterUnit?: Unit & { unitBuilding?: Building; floor?: Floor };
  meterTenant?: Tenant;
  createdAt?: string;
  updatedAt?: string;
}

export interface TierDetail {
  tier: number;
  start: number;
  end?: number;
  usage: number;
  rate: number;
  amount: number;
}

export interface EnergyReading {
  id: number;
  readingNo: string;
  meterId: number;
  readingDate: string;
  readingType: 'regular' | 'manual' | 'estimated' | 'final';
  previousReading: number;
  currentReading: number;
  usage: number;
  multiplier: number;
  actualUsage: number;
  unitPrice: number;
  totalAmount: number;
  tieredDetails?: TierDetail[];
  billPeriod?: string;
  isBilled: boolean;
  billId?: number;
  operatorId?: number;
  isAbnormal: boolean;
  abnormalReason?: string;
  workOrderId?: number;
  status: 'pending' | 'confirmed' | 'billed' | 'cancelled';
  description?: string;
  meter?: EnergyMeter & { meterUnit?: Unit; meterTenant?: Tenant };
  operator?: User;
  readingBill?: Bill;
  createdAt?: string;
  updatedAt?: string;
}

export interface TierConfig {
  start: number;
  rate: number;
}

export interface EnergyRate {
  id: number;
  rateName: string;
  energyType: 'electricity' | 'water' | 'gas';
  rateType: 'tiered' | 'time_of_use';
  tiers: TierConfig[];
  timeSlots?: any[];
  effectiveDate: string;
  expireDate?: string;
  isActive: boolean;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface EnergyAlert {
  id: number;
  alertNo: string;
  meterId: number;
  readingId?: number;
  alertType: 'usage_spike' | 'usage_drop' | 'negative_usage' | 'abnormal_reading' | 'threshold_exceed';
  alertLevel: 'low' | 'medium' | 'high' | 'urgent';
  previousPeriod?: string;
  previousUsage?: number;
  currentPeriod?: string;
  currentUsage: number;
  changeRate?: number;
  threshold?: number;
  alertMessage: string;
  workOrderId?: number;
  workOrderCreated: boolean;
  status: 'pending' | 'investigating' | 'resolved' | 'dismissed';
  resolvedAt?: string;
  resolvedBy?: number;
  resolutionNotes?: string;
  description?: string;
  meter?: EnergyMeter & { meterUnit?: Unit; meterTenant?: Tenant };
  reading?: EnergyReading;
  workOrder?: WorkOrder;
  resolver?: User;
  createdAt?: string;
  updatedAt?: string;
}

export interface EnergyStats {
  currentPeriod: string;
  current: {
    electricity: number;
    water: number;
    gas: number;
    totalUsage: number;
    totalAmount: number;
  };
  lastMonth: {
    period: string;
    data: {
      electricity: number;
      water: number;
      gas: number;
      totalUsage: number;
      totalAmount: number;
    };
    momRate: {
      electricity: number;
      water: number;
      gas: number;
      totalUsage: number;
      totalAmount: number;
    };
  };
  lastYear: {
    period: string;
    data: {
      electricity: number;
      water: number;
      gas: number;
      totalUsage: number;
      totalAmount: number;
    };
    yoyRate: {
      electricity: number;
      water: number;
      gas: number;
      totalUsage: number;
      totalAmount: number;
    };
  };
  alerts: {
    pending: number;
    investigating: number;
  };
}

// ==================== 公告沟通类型 ====================

export interface Announcement {
  id: number;
  announcementNo: string;
  title: string;
  content: string;
  summary?: string;
  announcementType: 'system' | 'property' | 'emergency' | 'activity';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  targetType: 'all' | 'building' | 'floor' | 'unit' | 'tenant';
  targetIds?: number[];
  publishDate: string;
  expireDate?: string;
  isPopup: boolean;
  requireConfirmation: boolean;
  confirmCount?: number;
  totalTargetCount?: number;
  viewCount?: number;
  attachments?: any[];
  authorId: number;
  status: 'draft' | 'pending' | 'published' | 'withdrawn' | 'expired';
  description?: string;
  author?: User;
  createdAt?: string;
  updatedAt?: string;
}

export interface Message {
  id: number;
  messageNo: string;
  messageType: 'system' | 'property' | 'tenant' | 'bill' | 'work_order' | 'parking' | 'announcement';
  senderType: 'user' | 'tenant' | 'system';
  senderId?: number;
  receiverType: 'user' | 'tenant';
  receiverId: number;
  title: string;
  content: string;
  relatedType?: string;
  relatedId?: number;
  relatedData?: any;
  isRead: boolean;
  readAt?: string;
  isPopup: boolean;
  requireConfirmation: boolean;
  isConfirmed: boolean;
  confirmedAt?: string;
  notificationChannels?: any;
  notificationsSent?: any;
  parentId?: number;
  status: 'active' | 'archived' | 'deleted';
  description?: string;
  sender?: User;
  receiverUser?: User;
  receiverTenant?: Tenant;
  replies?: Message[];
  parent?: Message;
  createdAt?: string;
  updatedAt?: string;
}

export interface Feedback {
  id: number;
  feedbackNo: string;
  feedbackType: 'complaint' | 'suggestion' | 'consult' | 'praise' | 'other';
  tenantId: number;
  unitId?: number;
  contactPerson?: string;
  contactPhone?: string;
  title: string;
  content: string;
  attachments?: any[];
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assigneeId?: number;
  status: 'pending' | 'assigned' | 'processing' | 'replied' | 'resolved' | 'closed';
  assignedAt?: string;
  repliedAt?: string;
  resolvedAt?: string;
  closedAt?: string;
  rating?: number;
  ratingComment?: string;
  workOrderId?: number;
  parentId?: number;
  description?: string;
  feedbackTenant?: Tenant;
  feedbackUnit?: Unit;
  assignee?: User;
  workOrder?: WorkOrder;
  feedbackReplies?: Feedback[];
  parentFeedback?: Feedback;
  createdAt?: string;
  updatedAt?: string;
}

export interface Notification {
  id: number;
  notificationNo: string;
  notificationType: 'sms' | 'email' | 'app_push' | 'wechat' | 'system';
  triggerType: 'manual' | 'auto_arrears' | 'auto_bill' | 'auto_contract' | 'auto_work_order' | 'auto_alert' | 'auto_announcement';
  messageId?: number;
  announcementId?: number;
  receiverType: 'user' | 'tenant';
  receiverId: number;
  receiverInfo?: {
    name?: string;
    phone?: string;
    email?: string;
    openid?: string;
  };
  title: string;
  content: string;
  templateCode?: string;
  templateParams?: any;
  relatedType?: string;
  relatedId?: number;
  relatedData?: any;
  scheduledAt?: string;
  sentAt?: string;
  deliveredAt?: string;
  readAt?: string;
  isSent: boolean;
  isDelivered: boolean;
  isRead: boolean;
  isFailed: boolean;
  failedReason?: string;
  retryCount?: number;
  externalMessageId?: string;
  responseData?: any;
  status: 'pending' | 'queued' | 'sending' | 'sent' | 'delivered' | 'read' | 'failed' | 'cancelled';
  description?: string;
  message?: Message;
  announcement?: Announcement;
  receiverTenant?: Tenant;
  createdAt?: string;
  updatedAt?: string;
}

export interface MessageStats {
  messages: {
    unread: number;
    unconfirmed: number;
  };
  feedbacks: {
    pending: number;
    assigned: number;
    processing: number;
  };
  notifications: {
    pending: number;
    failed: number;
  };
}
