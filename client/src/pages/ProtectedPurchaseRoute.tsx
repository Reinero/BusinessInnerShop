import type { ReactNode } from 'react';
import { ROLE_SUBJECT, useAuth } from '@lark-apaas/client-toolkit/auth';

import { Card, CardContent } from '@client/src/components/ui/card';
import { Skeleton } from '@client/src/components/ui/skeleton';

const ProtectedPurchaseRoute = ({ children }: { children: ReactNode }) => {
  const { ability, isLoading } = useAuth();
  if (isLoading) return <Skeleton className="mx-auto mt-16 h-64 max-w-2xl rounded-2xl" />;
  const allowed = ability.can('purchase_employee', ROLE_SUBJECT)
    || ability.can('purchase_ops_admin', ROLE_SUBJECT);
  if (!allowed) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20">
        <Card className="rounded-3xl text-center">
          <CardContent className="space-y-3 py-12">
            <h1 className="text-2xl font-semibold text-primary">尚未分配内购身份</h1>
            <p className="text-muted-foreground">请联系内购运营管理员，将你的飞书账号添加为“内购员工”后再访问。</p>
          </CardContent>
        </Card>
      </div>
    );
  }
  return <>{children}</>;
};

export default ProtectedPurchaseRoute;
