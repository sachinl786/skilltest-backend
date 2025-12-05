import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { GraphQLContext } from '../auth/context.js';
import { requireRole, requireAuth } from '../auth/permissions.js';
import { Employee, EmployeeFilter, EmployeeSort, PaginationInput } from '../types.js';

const statusValues = ['Active', 'On Leave', 'Inactive'] as const;
const statusEnum = z.enum(statusValues);

const employeeInputSchema = z.object({
  id: z.string().min(3).max(32).optional(),
  name: z.string().min(2),
  age: z.number().int().min(18).max(75),
  class: z.string().min(2),
  subjects: z.array(z.string().min(1)).min(1),
  attendance: z.number().min(0).max(100),
  attendanceHistory: z
    .array(
      z.object({
        month: z.string(),
        percentage: z.number().min(0).max(100)
      })
    )
    .optional(),
  roleTitle: z.string().min(2),
  email: z.string().email(),
  location: z.string().min(2),
  status: statusEnum,
  avatar: z.string().url().optional(),
  tags: z.array(z.string()).default([]),
  projects: z.array(z.string()).default([]),
  bio: z.string().min(4),
  flagged: z.boolean().optional()
});

const filterSchema = z.object({
  search: z.string().optional(),
  class: z.string().optional(),
  status: statusEnum.optional(),
  minAttendance: z.number().min(0).max(100).optional(),
  maxAttendance: z.number().min(0).max(100).optional()
});

const paginationSchema = z
  .object({
    page: z.number().int().min(1).optional(),
    pageSize: z.number().int().min(1).max(50).optional()
  })
  .optional();

const sortSchema = z
  .object({
    field: z.enum(['NAME', 'AGE', 'ATTENDANCE', 'STATUS', 'CLASS']),
    order: z.enum(['ASC', 'DESC'])
  })
  .optional();

const normalizeFilter = (filter?: unknown): EmployeeFilter | undefined => {
  if (!filter) return undefined;
  return filterSchema.parse(filter);
};

const normalizePagination = (pagination?: unknown): Partial<PaginationInput> | undefined => {
  if (!pagination) return undefined;
  return paginationSchema.parse(pagination);
};

const normalizeSort = (sort?: unknown): EmployeeSort | undefined => {
  if (!sort) return undefined;
  return sortSchema.parse(sort);
};

export const resolvers = {
  Query: {
    employees: async (_: unknown, args: Record<string, unknown>, context: GraphQLContext) => {
      requireAuth(context);
      const result = await context.employeeStore.list({
        filter: normalizeFilter(args.filter),
        pagination: normalizePagination(args.pagination),
        sort: normalizeSort(args.sort)
      });

      const totalPages = Math.max(Math.ceil(result.totalCount / result.pageSize), 1);

      return {
        nodes: result.nodes,
        totalCount: result.totalCount,
        pageInfo: {
          page: result.page,
          pageSize: result.pageSize,
          totalPages,
          hasNextPage: result.page < totalPages,
          hasPreviousPage: result.page > 1
        }
      };
    },
    employee: async (_: unknown, { id }: { id: string }, context: GraphQLContext) => {
      requireAuth(context);
      return context.loaders.employeeLoader.load(id);
    }
  },
  Mutation: {
    addEmployee: async (_: unknown, { input }: { input: Employee }, context: GraphQLContext) => {
      requireRole(context, ['ADMIN']);
      const parsed = employeeInputSchema.parse(input);
      const id = parsed.id ?? `EMP-${Date.now()}`;
      const employee: Employee = {
        ...parsed,
        id,
        attendanceHistory:
          parsed.attendanceHistory ??
          [
            { month: 'Jan', percentage: parsed.attendance },
            { month: 'Feb', percentage: parsed.attendance },
            { month: 'Mar', percentage: parsed.attendance }
          ]
      };
      await context.employeeStore.add(employee);
      context.loaders.employeeLoader.clear(id);
      return employee;
    },
    updateEmployee: async (_: unknown, { id, input }: { id: string; input: Partial<Employee> }, context: GraphQLContext) => {
      requireRole(context, ['ADMIN']);
      const parsed = employeeInputSchema.partial().parse(input);
      const updated = await context.employeeStore.update(id, parsed);
      context.loaders.employeeLoader.clear(id).prime(id, updated);
      return updated;
    },
    deleteEmployee: async (_: unknown, { id }: { id: string }, context: GraphQLContext) => {
      requireRole(context, ['ADMIN']);
      const removed = await context.employeeStore.delete(id);
      context.loaders.employeeLoader.clear(id);
      return removed;
    },
    flagEmployee: async (_: unknown, { id, flagged }: { id: string; flagged: boolean }, context: GraphQLContext) => {
      requireRole(context, ['ADMIN', 'EMPLOYEE']);
      const updated = await context.employeeStore.update(id, { flagged });
      context.loaders.employeeLoader.clear(id).prime(id, updated);
      return updated;
    },
    login: async (_: unknown, { username, password }: { username: string; password: string }, context: GraphQLContext) => {
      const record = context.authHelpers.userMap.get(username);
      if (!record) {
        throw new Error('Invalid credentials');
      }
      const valid = await bcrypt.compare(password, record.passwordHash);
      if (!valid) {
        throw new Error('Invalid credentials');
      }

      const payload = {
        id: record.id,
        username: record.username,
        name: record.name,
        role: record.role
      };

      return {
        token: context.authHelpers.signToken(payload),
        user: payload
      };
    }
  }
};

