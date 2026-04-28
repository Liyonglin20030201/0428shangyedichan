import { request } from '@/utils/request';
import { 
  LoginResponse, User, Building, Floor, Unit, Tenant, LeaseContract, 
  Bill, Payment, Invoice, WorkOrder,
  PaginationParams, PaginationResponse,
  DashboardStats, RentTrendItem, BuildingOccupancy, UnitStatusDistribution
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
