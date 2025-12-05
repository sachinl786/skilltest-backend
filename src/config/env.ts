import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const numberFromEnv = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export type AppConfig = {
  port: number;
  nodeEnv: 'development' | 'production' | 'test';
  jwtSecret: string;
  clientOrigin: string;
  cacheTtlSeconds: number;
  adminPassword: string;
  employeePassword: string;
  dataDir: string;
};

export const config: AppConfig = {
  port: numberFromEnv(process.env.PORT, 4000),
  nodeEnv: (process.env.NODE_ENV as AppConfig['nodeEnv']) ?? 'development',
  jwtSecret: process.env.JWT_SECRET ?? 'replace_me',
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  cacheTtlSeconds: numberFromEnv(process.env.CACHE_TTL_SECONDS, 60),
  adminPassword: process.env.ADMIN_PASSWORD ?? 'admin123',
  employeePassword: process.env.EMPLOYEE_PASSWORD ?? 'employee123',
  dataDir: path.resolve(process.cwd(), 'data')
};

