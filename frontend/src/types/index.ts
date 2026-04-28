export interface User {
  id: number;
  username: string;
  name: string;
  role: 'admin' | 'finance' | 'property';
  phone?: string;
  email?: string;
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
