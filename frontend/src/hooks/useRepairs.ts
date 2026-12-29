import { useQuery } from '@tanstack/react-query';
import { repairApi, repairerApi } from '../api/repairs';

export const useRepairShops = () => useQuery({ queryKey: ['repair-shops'], queryFn: repairApi.shops });
export const useOpenRepairs = () => useQuery({ queryKey: ['repairer', 'open'], queryFn: repairerApi.open });
export const useRepairJobs = () => useQuery({ queryKey: ['repairer', 'jobs'], queryFn: repairerApi.jobs });
