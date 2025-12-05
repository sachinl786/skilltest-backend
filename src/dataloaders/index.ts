import DataLoader from 'dataloader';
import { EmployeeStore } from '../data/employeeStore.js';
import { Employee } from '../types.js';

export type Loaders = {
  employeeLoader: DataLoader<string, Employee | null>;
};

export const buildLoaders = (store: EmployeeStore): Loaders => {
  return {
    employeeLoader: new DataLoader(async (ids: readonly string[]) => {
      const { nodes } = await store.list();
      const map = new Map(nodes.map((employee) => [employee.id, employee]));
      return ids.map((id) => map.get(id) ?? null);
    })
  };
};

