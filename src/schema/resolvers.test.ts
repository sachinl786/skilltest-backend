import path from 'path';
import os from 'os';
import { promises as fs } from 'fs';
import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { resolvers } from './resolvers.js';
import { EmployeeStore } from '../data/employeeStore.js';
import { buildLoaders } from '../dataloaders/index.js';
import { GraphQLContext } from '../auth/context.js';
import { Employee } from '../types.js';

const sampleEmployees: Employee[] = [
  {
    id: 'EMP-900',
    name: 'Test Active',
    age: 31,
    class: 'Platform',
    subjects: ['GraphQL', 'Node'],
    attendance: 97,
    attendanceHistory: [
      { month: 'Jan', percentage: 97 },
      { month: 'Feb', percentage: 96 },
      { month: 'Mar', percentage: 98 }
    ],
    roleTitle: 'Staff Engineer',
    email: 'active@example.com',
    location: 'Remote',
    status: 'Active',
    avatar: 'https://example.com/avatar-active.jpg',
    tags: ['Mentor'],
    projects: ['Atlas'],
    bio: 'Active employee profile.',
    flagged: false
  },
  {
    id: 'EMP-901',
    name: 'Test On Leave',
    age: 29,
    class: 'Design',
    subjects: ['UX', 'Design Systems'],
    attendance: 82,
    attendanceHistory: [
      { month: 'Jan', percentage: 80 },
      { month: 'Feb', percentage: 83 },
      { month: 'Mar', percentage: 82 }
    ],
    roleTitle: 'Product Designer',
    email: 'leave@example.com',
    location: 'Remote',
    status: 'On Leave',
    avatar: 'https://example.com/avatar-leave.jpg',
    tags: ['Brand'],
    projects: ['Nebula'],
    bio: 'On leave employee profile.',
    flagged: false
  }
];

const buildContext = (store: EmployeeStore, role: 'ADMIN' | 'EMPLOYEE', dataDir: string): GraphQLContext => ({
  user: {
    id: 'USR-TEST',
    username: role.toLowerCase(),
    name: 'Test User',
    role
  },
  employeeStore: store,
  loaders: buildLoaders(store),
  config: {
    port: 0,
    nodeEnv: 'test',
    jwtSecret: 'unit-test-secret',
    clientOrigin: 'http://localhost',
    cacheTtlSeconds: 60,
    adminPassword: 'admin',
    employeePassword: 'employee',
    dataDir
  },
  authHelpers: {
    signToken: () => 'signed-token',
    userMap: new Map()
  }
});

describe('GraphQL resolvers', () => {
  let tmpDir: string;
  let store: EmployeeStore;

  beforeAll(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'Assignment-store-'));
    await fs.mkdir(tmpDir, { recursive: true });
    await fs.writeFile(path.join(tmpDir, 'employees.json'), JSON.stringify(sampleEmployees, null, 2), 'utf-8');
    store = new EmployeeStore(tmpDir);
    await store.init();
  });

  afterAll(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('returns paginated employee list with filters applied', async () => {
    const context = buildContext(store, 'ADMIN', tmpDir);
    const result = await resolvers.Query.employees(
      {},
      {
        filter: { status: 'Active' },
        pagination: { page: 1, pageSize: 1 },
        sort: { field: 'NAME', order: 'ASC' }
      },
      context
    );

    expect(result.totalCount).toBe(1);
    expect(result.nodes).toHaveLength(1);
    expect(result.nodes[0].status).toBe('Active');
    expect(result.pageInfo).toMatchObject({
      page: 1,
      pageSize: 1,
      hasNextPage: false,
      hasPreviousPage: false
    });
  });

  it('allows employee role to flag a record', async () => {
    const context = buildContext(store, 'EMPLOYEE', tmpDir);
    const updated = await resolvers.Mutation.flagEmployee({}, { id: 'EMP-901', flagged: true }, context);
    expect(updated.flagged).toBe(true);

    const stored = await store.getById('EMP-901');
    expect(stored?.flagged).toBeTruthy();
  });
});

