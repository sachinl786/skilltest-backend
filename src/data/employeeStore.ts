import fs from 'fs';
import { readFile, writeFile } from 'fs/promises';
import path from 'path';
import { Employee, EmployeeFilter, EmployeeSort, PaginatedResult, PaginationInput } from '../types.js';
import { logger } from '../utils/logger.js';

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;

const normalizePagination = (pagination?: Partial<PaginationInput>): PaginationInput => ({
  page: Math.max(pagination?.page ?? DEFAULT_PAGE, 1),
  pageSize: Math.min(Math.max(pagination?.pageSize ?? DEFAULT_PAGE_SIZE, 1), 50)
});

export class EmployeeStore {
  private readonly filePath: string;
  private employees: Map<string, Employee> = new Map();

  constructor(dataDir: string) {
    this.filePath = path.join(dataDir, 'employees.json');
  }

  async init(): Promise<void> {
    try {
      const exists = fs.existsSync(this.filePath);
      if (!exists) {
        await fs.promises.mkdir(path.dirname(this.filePath), { recursive: true });
        await writeFile(this.filePath, JSON.stringify(this.seedData(), null, 2), 'utf-8');
      }

      const buffer = await readFile(this.filePath, 'utf-8');
      const parsed: Employee[] = JSON.parse(buffer);
      this.employees = new Map(parsed.map((employee) => [employee.id, employee]));
      logger.info({ count: this.employees.size }, 'Employee store hydrated');
    } catch (error) {
      logger.error({ err: error }, 'Failed to init employee store');
      throw error;
    }
  }

  private seedData(): Employee[] {
    // minimal sample dataset used only when no data file exists
    return [
      {
        id: 'EMP-001',
        name: 'Amina Patel',
        age: 32,
        class: 'Platform Engineering',
        subjects: ['GraphQL', 'Node.js', 'Kubernetes'],
        attendance: 96,
        attendanceHistory: [
          { month: 'Jan', percentage: 95 },
          { month: 'Feb', percentage: 97 },
          { month: 'Mar', percentage: 96 }
        ],
        roleTitle: 'Staff Engineer',
        email: 'amina.patel@example.com',
        location: 'New York',
        status: 'Active',
        avatar: 'https://randomuser.me/api/portraits/women/44.jpg',
        tags: ['Mentor', 'D&I Council'],
        projects: ['Atlas API', 'Realtime Mesh'],
        bio: 'Leads the graph platform initiative with a focus on DX.',
        flagged: false
      },
      {
        id: 'EMP-002',
        name: 'Luca Moretti',
        age: 28,
        class: 'Data Science',
        subjects: ['Python', 'ML Ops', 'Analytics'],
        attendance: 88,
        attendanceHistory: [
          { month: 'Jan', percentage: 82 },
          { month: 'Feb', percentage: 90 },
          { month: 'Mar', percentage: 92 }
        ],
        roleTitle: 'Senior Data Scientist',
        email: 'luca.moretti@example.com',
        location: 'Milan',
        status: 'Active',
        avatar: 'https://randomuser.me/api/portraits/men/65.jpg',
        tags: ['Keynote Speaker'],
        projects: ['Insight Lake', 'Forecast Core'],
        bio: 'Brings clarity to data stories and experimentation.',
        flagged: false
      },
      {
        id: 'EMP-003',
        name: 'Sofia Nguyen',
        age: 35,
        class: 'Design Systems',
        subjects: ['Design Tokens', 'Accessibility', 'Storybook'],
        attendance: 92,
        attendanceHistory: [
          { month: 'Jan', percentage: 90 },
          { month: 'Feb', percentage: 94 },
          { month: 'Mar', percentage: 92 }
        ],
        roleTitle: 'Product Design Lead',
        email: 'sofia.nguyen@example.com',
        location: 'Singapore',
        status: 'On Leave',
        avatar: 'https://randomuser.me/api/portraits/women/9.jpg',
        tags: ['A11y Guild', 'Brand'],
        projects: ['Nebula Design Kit'],
        bio: 'Creates joyful, inclusive experiences.',
        flagged: false
      }
    ];
  }

  private toArray(): Employee[] {
    return Array.from(this.employees.values());
  }

  private persist(): Promise<void> {
    return writeFile(this.filePath, JSON.stringify(this.toArray(), null, 2), 'utf-8');
  }

  private applyFilter(employees: Employee[], filter?: EmployeeFilter): Employee[] {
    if (!filter) return employees;
    return employees.filter((employee) => {
      const searchMatch = filter.search
        ? `${employee.name} ${employee.roleTitle} ${employee.class} ${employee.location}`
            .toLowerCase()
            .includes(filter.search.toLowerCase())
        : true;
      const classMatch = filter.class ? employee.class === filter.class : true;
      const statusMatch = filter.status ? employee.status === filter.status : true;
      const minAttendance = filter.minAttendance ?? 0;
      const maxAttendance = filter.maxAttendance ?? 100;
      const attendanceMatch = employee.attendance >= minAttendance && employee.attendance <= maxAttendance;
      return searchMatch && classMatch && statusMatch && attendanceMatch;
    });
  }

  private applySort(employees: Employee[], sort?: EmployeeSort): Employee[] {
    if (!sort) return employees;
    const direction = sort.order === 'ASC' ? 1 : -1;
    return [...employees].sort((a, b) => {
      switch (sort.field) {
        case 'AGE':
          return (a.age - b.age) * direction;
        case 'ATTENDANCE':
          return (a.attendance - b.attendance) * direction;
        case 'STATUS':
          return a.status.localeCompare(b.status) * direction;
        case 'CLASS':
          return a.class.localeCompare(b.class) * direction;
        case 'NAME':
        default:
          return a.name.localeCompare(b.name) * direction;
      }
    });
  }

  async list(options?: {
    filter?: EmployeeFilter;
    pagination?: Partial<PaginationInput>;
    sort?: EmployeeSort;
  }): Promise<PaginatedResult<Employee>> {
    const pagination = normalizePagination(options?.pagination);
    const filtered = this.applyFilter(this.toArray(), options?.filter);
    const sorted = this.applySort(filtered, options?.sort);
    const start = (pagination.page - 1) * pagination.pageSize;
    const nodes = sorted.slice(start, start + pagination.pageSize);
    return {
      nodes,
      totalCount: filtered.length,
      page: pagination.page,
      pageSize: pagination.pageSize
    };
  }

  async getById(id: string): Promise<Employee | null> {
    return this.employees.get(id) ?? null;
  }

  async add(payload: Employee): Promise<Employee> {
    if (this.employees.has(payload.id)) {
      throw new Error('Employee already exists');
    }
    this.employees.set(payload.id, payload);
    await this.persist();
    return payload;
  }

  async update(id: string, payload: Partial<Employee>): Promise<Employee> {
    const existing = this.employees.get(id);
    if (!existing) throw new Error('Employee not found');
    const updated = { ...existing, ...payload, id: existing.id };
    this.employees.set(id, updated);
    await this.persist();
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const existed = this.employees.delete(id);
    if (existed) {
      await this.persist();
    }
    return existed;
  }
}

