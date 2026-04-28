import { request } from '@/utils/request';
import { 
  LoginResponse, User, Building, Floor, Unit, Tenant, LeaseContract, 
  Bill, Payment, Invoice, WorkOrder,
  PaginationParams, PaginationResponse,
  DashboardStats, RentTrendItem, BuildingOccupancy, UnitStatusDistribution,
  ParkingSpace, ParkingLease, ParkingTempRecord, ParkingStats,
  EnergyMeter, EnergyReading, EnergyRate, EnergyAlert, EnergyStats,
  Announcement, Message, Feedback, Notification, MessageStats
} from '@/types';

// ==================== 认证相关 ====================

export const authApi = {
  login: (data: { username: string; password: string }) => 
    request.post<LoginResponse>('/auth/login', data),
  
  getCurrentUser: () => 
    request.get<{ user: User }>('/auth/me'),
  
  changePassword: (data: { oldPassword: string; newPassword: string }) => 
    request.put('/auth/change-password', data),
};

// ==================== 用户管理 ====================

export const userApi = {
  getList: (params?: PaginationParams & { keyword?: string; role?: string; status?: number }) =>
    request.get<PaginationResponse<User>>('/users', { params }),
  
  getById: (id: number) =>
    request.get<User>(`/users/${id}`),
  
  create: (data: Partial<User> & { password: string }) =>
    request.post<{ message: string; data: User }>('/users', data),
  
  update: (id: number, data: Partial<User>) =>
    request.put<{ message: string; data: User }>(`/users/${id}`, data),
  
  delete: (id: number) =>
    request.delete(`/users/${id}`),
  
  resetPassword: (id: number, data: { newPassword: string }) =>
    request.post(`/users/${id}/reset-password`, data),
};

// ==================== 资产管理 ====================

export const assetApi = {
  // 楼盘
  getBuildings: (params?: PaginationParams & { keyword?: string; status?: number }) =>
    request.get<PaginationResponse<Building>>('/assets/buildings', { params }),
  
  getAllBuildings: () =>
    request.get<{ data: Building[] }>('/assets/buildings/all'),
  
  getBuildingById: (id: number) =>
    request.get<Building & { floors: Floor[] }>(`/assets/buildings/${id}`),
  
  createBuilding: (data: Partial<Building>) =>
    request.post<{ message: string; data: Building }>('/assets/buildings', data),
  
  updateBuilding: (id: number, data: Partial<Building>) =>
    request.put<{ message: string; data: Building }>(`/assets/buildings/${id}`, data),
  
  deleteBuilding: (id: number) =>
    request.delete(`/assets/buildings/${id}`),
  
  // 楼层
  getFloors: (params?: PaginationParams & { buildingId?: number }) =>
    request.get<PaginationResponse<Floor>>('/assets/floors', { params }),
  
  getFloorsByBuilding: (buildingId: number) =>
    request.get<{ data: Floor[] }>(`/assets/buildings/${buildingId}/floors`),
  
  createFloor: (data: Partial<Floor>) =>
    request.post<{ message: string; data: Floor }>('/assets/floors', data),
  
  updateFloor: (id: number, data: Partial<Floor>) =>
    request.put<{ message: string; data: Floor }>(`/assets/floors/${id}`, data),
  
  deleteFloor: (id: number) =>
    request.delete(`/assets/floors/${id}`),
  
  // 单元
  getUnits: (params?: PaginationParams & { buildingId?: number; floorId?: number; status?: string }) =>
    request.get<PaginationResponse<Unit>>('/assets/units', { params }),
  
  getUnitById: (id: number) =>
    request.get<Unit>(`/assets/units/${id}`),
  
  createUnit: (data: Partial<Unit>) =>
    request.post<{ message: string; data: Unit }>('/assets/units', data),
  
  updateUnit: (id: number, data: Partial<Unit>) =>
    request.put<{ message: string; data: Unit }>(`/assets/units/${id}`, data),
  
  deleteUnit: (id: number) =>
    request.delete(`/assets/units/${id}`),
};

// ==================== 租赁管理 ====================

export const leaseApi = {
  // 租户
  getTenants: (params?: PaginationParams & { keyword?: string; status?: number }) =>
    request.get<PaginationResponse<Tenant>>('/leases/tenants', { params }),
  
  getAllTenants: () =>
    request.get<{ data: Tenant[] }>('/leases/tenants/all'),
  
  getTenantById: (id: number) =>
    request.get<Tenant>(`/leases/tenants/${id}`),
  
  createTenant: (data: Partial<Tenant>) =>
    request.post<{ message: string; data: Tenant }>('/leases/tenants', data),
  
  updateTenant: (id: number, data: Partial<Tenant>) =>
    request.put<{ message: string; data: Tenant }>(`/leases/tenants/${id}`, data),
  
  deleteTenant: (id: number) =>
    request.delete(`/leases/tenants/${id}`),
  
  // 合同
  getContracts: (params?: PaginationParams & { tenantId?: number; unitId?: number; status?: string }) =>
    request.get<PaginationResponse<LeaseContract>>('/leases/contracts', { params }),
  
  getContractById: (id: number) =>
    request.get<LeaseContract & { bills: Bill[] }>(`/leases/contracts/${id}`),
  
  createContract: (data: Partial<LeaseContract>) =>
    request.post<{ message: string; data: LeaseContract }>('/leases/contracts', data),
  
  renewContract: (id: number, data: { newEndDate: string; newMonthlyRent?: number; description?: string }) =>
    request.post<{ message: string; data: LeaseContract }>(`/leases/contracts/${id}/renew`, data),
  
  terminateContract: (id: number, data?: { terminateDate?: string; reason?: string }) =>
    request.post(`/leases/contracts/${id}/terminate`, data),
  
  // 账单
  getBills: (params?: PaginationParams & { tenantId?: number; contractId?: number; status?: string; billPeriod?: string }) =>
    request.get<PaginationResponse<Bill>>('/leases/bills', { params }),
  
  getBillById: (id: number) =>
    request.get<Bill>(`/leases/bills/${id}`),
  
  createBill: (data: Partial<Bill>) =>
    request.post<{ message: string; data: Bill }>('/leases/bills', data),
};

// ==================== 财务管理 ====================

export const financeApi = {
  // 收款
  getPayments: (params?: PaginationParams & { tenantId?: number; billId?: number; startDate?: string; endDate?: string }) =>
    request.get<PaginationResponse<Payment>>('/finance/payments', { params }),
  
  getPaymentById: (id: number) =>
    request.get<Payment>(`/finance/payments/${id}`),
  
  createPayment: (data: Partial<Payment>) =>
    request.post<{ message: string; data: Payment }>('/finance/payments', data),
  
  cancelPayment: (id: number) =>
    request.post(`/finance/payments/${id}/cancel`),
  
  // 发票
  getInvoices: (params?: PaginationParams & { tenantId?: number; paymentId?: number; startDate?: string; endDate?: string }) =>
    request.get<PaginationResponse<Invoice>>('/finance/invoices', { params }),
  
  createInvoice: (data: Partial<Invoice>) =>
    request.post<{ message: string; data: Invoice }>('/finance/invoices', data),
  
  voidInvoice: (id: number) =>
    request.post(`/finance/invoices/${id}/void`),
  
  // 统计
  getStats: (params?: { startDate?: string; endDate?: string; tenantId?: number }) =>
    request.get('/finance/stats', { params }),
};

// ==================== 工单管理 ====================

export const workOrderApi = {
  getList: (params?: PaginationParams & { 
    orderType?: string; 
    status?: string; 
    priority?: string;
    assigneeId?: number;
    reporterId?: number;
    keyword?: string;
  }) =>
    request.get<PaginationResponse<WorkOrder>>('/work-orders', { params }),
  
  getStats: () =>
    request.get('/work-orders/stats'),
  
  getById: (id: number) =>
    request.get<WorkOrder>(`/work-orders/${id}`),
  
  create: (data: Partial<WorkOrder>) =>
    request.post<{ message: string; data: WorkOrder }>('/work-orders', data),
  
  update: (id: number, data: Partial<WorkOrder>) =>
    request.put<{ message: string; data: WorkOrder }>(`/work-orders/${id}`, data),
  
  assign: (id: number, data: { assigneeId: number; estimatedTime?: number }) =>
    request.post<{ message: string; data: WorkOrder }>(`/work-orders/${id}/assign`, data),
  
  start: (id: number) =>
    request.post(`/work-orders/${id}/start`),
  
  complete: (id: number, data?: { result?: string; cost?: number }) =>
    request.post(`/work-orders/${id}/complete`, data),
  
  cancel: (id: number, data?: { reason?: string }) =>
    request.post(`/work-orders/${id}/cancel`, data),
};

// ==================== 仪表盘 ====================

export const dashboardApi = {
  getStats: () =>
    request.get<DashboardStats>('/dashboard/stats'),
  
  getRentTrend: (params?: { months?: number }) =>
    request.get<{ data: RentTrendItem[] }>('/dashboard/rent-trend', { params }),
  
  getBuildingOccupancy: () =>
    request.get<{ data: BuildingOccupancy[] }>('/dashboard/building-occupancy'),
  
  getUnitStatusDistribution: () =>
    request.get<{ data: UnitStatusDistribution[] }>('/dashboard/unit-status'),
  
  getRecentActivities: (params?: { limit?: number }) =>
    request.get('/dashboard/recent-activities', { params }),
  
  getExpiryAlerts: () =>
    request.get<{ expiringContracts: LeaseContract[]; overdueBills: Bill[] }>('/dashboard/expiry-alerts'),
};

// ==================== 停车管理 ====================

export const parkingApi = {
  // 车位
  getSpaces: (params?: PaginationParams & { buildingId?: number; spaceType?: string; status?: string; keyword?: string }) =>
    request.get<PaginationResponse<ParkingSpace>>('/parking/spaces', { params }),
  
  getSpaceById: (id: number) =>
    request.get<ParkingSpace>(`/parking/spaces/${id}`),
  
  createSpace: (data: Partial<ParkingSpace>) =>
    request.post<{ message: string; data: ParkingSpace }>('/parking/spaces', data),
  
  updateSpace: (id: number, data: Partial<ParkingSpace>) =>
    request.put<{ message: string; data: ParkingSpace }>(`/parking/spaces/${id}`, data),
  
  deleteSpace: (id: number) =>
    request.delete(`/parking/spaces/${id}`),
  
  // 月租绑定
  getLeases: (params?: PaginationParams & { tenantId?: number; parkingSpaceId?: number; status?: string; keyword?: string }) =>
    request.get<PaginationResponse<ParkingLease>>('/parking/leases', { params }),
  
  createLease: (data: Partial<ParkingLease>) =>
    request.post<{ message: string; data: ParkingLease }>('/parking/leases', data),
  
  terminateLease: (id: number, data?: { reason?: string }) =>
    request.post(`/parking/leases/${id}/terminate`, data),
  
  // 临时停车
  getTempRecords: (params?: PaginationParams & { plateNumber?: string; status?: string; startDate?: string; endDate?: string }) =>
    request.get<PaginationResponse<ParkingTempRecord>>('/parking/temp-records', { params }),
  
  createTempEntry: (data: { parkingSpaceId?: number; plateNumber: string; enterTime?: string }) =>
    request.post<{ message: string; data: ParkingTempRecord }>('/parking/temp-records', data),
  
  processTempExit: (id: number, data?: { exitTime?: string }) =>
    request.post<{ message: string; data: ParkingTempRecord; qrData?: any }>(`/parking/temp-records/${id}/exit`, data),
  
  confirmTempPayment: (id: number, data?: { paymentMethod?: string; paidAmount?: number }) =>
    request.post(`/parking/temp-records/${id}/pay`, data),
  
  // 统计
  getStats: () =>
    request.get<ParkingStats>('/parking/stats'),
};

// ==================== 能耗管理 ====================

export const energyApi = {
  // 表具
  getMeters: (params?: PaginationParams & { unitId?: number; tenantId?: number; meterType?: string; status?: string; keyword?: string }) =>
    request.get<PaginationResponse<EnergyMeter>>('/energy/meters', { params }),
  
  createMeter: (data: Partial<EnergyMeter>) =>
    request.post<{ message: string; data: EnergyMeter }>('/energy/meters', data),
  
  // 抄表
  getReadings: (params?: PaginationParams & { meterId?: number; billPeriod?: string; status?: string; startDate?: string; endDate?: string }) =>
    request.get<PaginationResponse<EnergyReading>>('/energy/readings', { params }),
  
  createReading: (data: Partial<EnergyReading>) =>
    request.post<{ message: string; data: EnergyReading; hasAnomalies?: boolean; anomalies?: any[] }>('/energy/readings', data),
  
  // 告警
  getAlerts: (params?: PaginationParams & { meterId?: number; alertType?: string; status?: string; alertLevel?: string }) =>
    request.get<PaginationResponse<EnergyAlert>>('/energy/alerts', { params }),
  
  createWorkOrderFromAlert: (alertId: number) =>
    request.post<{ message: string; workOrderId: number; workOrderNo: string }>(`/energy/alerts/${alertId}/create-work-order`),
  
  // 费率
  getRates: (params?: { energyType?: string; isActive?: boolean }) =>
    request.get<{ data: EnergyRate[] }>('/energy/rates', { params }),
  
  createRate: (data: Partial<EnergyRate>) =>
    request.post<{ message: string; data: EnergyRate }>('/energy/rates', data),
  
  // 统计
  getStats: (params?: { period?: string; year?: number; month?: number; unitId?: number; tenantId?: number }) =>
    request.get<EnergyStats>('/energy/stats', { params }),
};

// ==================== 公告沟通 ====================

export const announcementApi = {
  // 公告
  getAnnouncements: (params?: PaginationParams & { announcementType?: string; status?: string; priority?: string; isPopup?: boolean; keyword?: string }) =>
    request.get<PaginationResponse<Announcement>>('/announcements/announcements', { params }),
  
  getAnnouncementById: (id: number) =>
    request.get<Announcement>(`/announcements/announcements/${id}`),
  
  createAnnouncement: (data: Partial<Announcement>) =>
    request.post<{ message: string; data: Announcement }>('/announcements/announcements', data),
  
  // 消息
  getMessages: (params?: PaginationParams & { messageType?: string; isRead?: boolean; receiverType?: string; receiverId?: number; keyword?: string }) =>
    request.get<PaginationResponse<Message>>('/announcements/messages', { params }),
  
  markMessageRead: (id: number, data?: { confirm?: boolean }) =>
    request.post(`/announcements/messages/${id}/read`, data),
  
  // 反馈
  getFeedbacks: (params?: PaginationParams & { feedbackType?: string; status?: string; priority?: string; tenantId?: number; assigneeId?: number; keyword?: string }) =>
    request.get<PaginationResponse<Feedback>>('/announcements/feedbacks', { params }),
  
  createFeedback: (data: Partial<Feedback>) =>
    request.post<{ message: string; data: Feedback }>('/announcements/feedbacks', data),
  
  assignFeedback: (id: number, data: { assigneeId: number }) =>
    request.post(`/announcements/feedbacks/${id}/assign`, data),
  
  replyFeedback: (id: number, data: { content: string; attachments?: any[]; resolve?: boolean }) =>
    request.post(`/announcements/feedbacks/${id}/reply`, data),
  
  // 催缴通知
  createArrearsNotification: (data: { billIds: number[]; channels?: string[] }) =>
    request.post<{ message: string; data: any[] }>('/announcements/arrears-notification', data),
  
  // 通知记录
  getNotifications: (params?: PaginationParams & { notificationType?: string; triggerType?: string; status?: string; receiverId?: number }) =>
    request.get<PaginationResponse<Notification>>('/announcements/notifications', { params }),
  
  // 统计
  getStats: () =>
    request.get<MessageStats>('/announcements/stats'),
};
