import { GraphQLContext } from './context.js';

export const requireAuth = (context: GraphQLContext) => {
  if (!context.user) {
    throw new Error('Authentication required');
  }
  return context.user;
};

export const requireRole = (context: GraphQLContext, allowed: Array<'ADMIN' | 'EMPLOYEE'>) => {
  const user = requireAuth(context);
  if (!allowed.includes(user.role)) {
    throw new Error('Insufficient permissions');
  }
  return user;
};

