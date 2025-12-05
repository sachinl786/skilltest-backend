export type Role = 'ADMIN' | 'EMPLOYEE';

export type AttendanceRecord = {
  month: string;
  percentage: number;
};

export type Employee = {
  id: string;
  name: string;
  age: number;
  class: string;
  subjects: string[];
  attendance: number;
  attendanceHistory: AttendanceRecord[];
  roleTitle: string;
  email: string;
  location: string;
  status: 'Active' | 'On Leave' | 'Inactive';
  avatar?: string;
  tags: string[];
  projects: string[];
  bio: string;
  flagged?: boolean;
};

export type EmployeeFilter = {
  search?: string;
  class?: string;
  status?: Employee['status'];
  minAttendance?: number;
  maxAttendance?: number;
};

export type SortOrder = 'ASC' | 'DESC';
export type EmployeeSortField = 'NAME' | 'AGE' | 'ATTENDANCE' | 'STATUS' | 'CLASS';

export type EmployeeSort = {
  field: EmployeeSortField;
  order: SortOrder;
};

export type PaginationInput = {
  page: number;
  pageSize: number;
};

export type PaginatedResult<T> = {
  nodes: T[];
  totalCount: number;
  page: number;
  pageSize: number;
};

export type AuthUser = {
  id: string;
  username: string;
  role: Role;
  name: string;
};

