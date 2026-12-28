import { ArrowLeftRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';

export function TransactionsPage() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={t('transactions.title')} />
      <Card className="p-0 sm:p-0">
        <EmptyState
          icon={ArrowLeftRight}
          title={t('transactions.emptyTitle')}
          text={t('transactions.emptyText')}
        />
      </Card>
    </>
  );
}
