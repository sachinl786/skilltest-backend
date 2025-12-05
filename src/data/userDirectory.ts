import bcrypt from 'bcryptjs';
import { AppConfig } from '../config/env.js';
import { Role } from '../types.js';

export type UserRecord = {
  id: string;
  username: string;
  name: string;
  role: Role;
  passwordHash: string;
};

export const buildUserDirectory = (config: AppConfig): UserRecord[] => {
  const adminHash = bcrypt.hashSync(config.adminPassword, 10);
  const employeeHash = bcrypt.hashSync(config.employeePassword, 10);

  return [
    {
      id: 'USR-ADMIN-001',
      username: 'admin',
      name: 'Graph Admin',
      role: 'ADMIN',
      passwordHash: adminHash
    },
    {
      id: 'USR-EMP-001',
      username: 'employee',
      name: 'Tile Viewer',
      role: 'EMPLOYEE',
      passwordHash: employeeHash
    }
  ];
};

