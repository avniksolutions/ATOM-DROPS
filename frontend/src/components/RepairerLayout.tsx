import type { ReactNode } from 'react';
import { Inbox, LayoutDashboard, Wrench } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';
import { useOpenRepairs, useRepairJobs } from '../hooks/useRepairs';
import DashboardLayout from './DashboardLayout';

export default function RepairerLayout({ children }: { children: ReactNode }) {
  const { t } = useLang();
  const open = useOpenRepairs();
  const jobs = useRepairJobs();
  return (
    <DashboardLayout links={[
      { to: '/dashboard/repairer', icon: LayoutDashboard, label: t('sl.dashboard') },
      { to: '/dashboard/repairer/requests', icon: Inbox, label: t('rr.requests'), badge: open.data?.filter((r) => r.quotes.length === 0).length },
      { to: '/dashboard/repairer/jobs', icon: Wrench, label: t('rr.jobs'), badge: jobs.data?.filter((r) => r.status === 'ACCEPTED').length },
    ]}>
      {children}
    </DashboardLayout>
  );
}
