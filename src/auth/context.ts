import { Request } from 'express';
import jwt from 'jsonwebtoken';
import { AppConfig } from '../config/env.js';
import { AuthUser } from '../types.js';
import { EmployeeStore } from '../data/employeeStore.js';
import { buildUserDirectory, UserRecord } from '../data/userDirectory.js';
import { buildLoaders, Loaders } from '../dataloaders/index.js';
import { logger } from '../utils/logger.js';

export type GraphQLContext = {
  user?: AuthUser;
  employeeStore: EmployeeStore;
  loaders: Loaders;
  config: AppConfig;
  authHelpers: {
    signToken: (payload: AuthUser) => string;
    userMap: Map<string, UserRecord>;
  };
};

const buildUserMap = (users: UserRecord[]): Map<string, UserRecord> => {
  return new Map(users.map((user) => [user.username, user]));
};

export const createContextFactory = async (config: AppConfig) => {
  const employeeStore = new EmployeeStore(config.dataDir);
  await employeeStore.init();

  const users = buildUserDirectory(config);
  const userMap = buildUserMap(users);

  const signToken = (payload: AuthUser) =>
    jwt.sign(payload, config.jwtSecret, { expiresIn: config.nodeEnv === 'production' ? '4h' : '12h' });

  const verifyToken = (token: string): AuthUser | undefined => {
    try {
      return jwt.verify(token, config.jwtSecret) as AuthUser;
    } catch (error) {
      logger.warn({ err: error }, 'Invalid token');
      return undefined;
    }
  };

  const loaders = buildLoaders(employeeStore);

  return {
    async contextFunction({ req }: { req: Request }): Promise<GraphQLContext> {
      const authHeader = req.headers.authorization;
      let user: AuthUser | undefined;

      if (authHeader?.startsWith('Bearer ')) {
        user = verifyToken(authHeader.slice(7));
      }

      return {
        user,
        employeeStore,
        loaders,
        config,
        authHelpers: {
          signToken,
          userMap
        }
      };
    },
    auth: {
      signToken,
      userMap
    }
  };
};

