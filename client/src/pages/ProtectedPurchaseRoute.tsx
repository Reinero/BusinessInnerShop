import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Clock3, RefreshCw, ShieldCheck } from 'lucide-react';
import { ROLE_SUBJECT, useAuth } from '@lark-apaas/client-toolkit/auth';

import type { PurchaseActivityView } from '@shared/api.interface';
import { purchase } from '@client/src/api';
import { Button } from '@client/src/components/ui/button';
import { Card, CardContent } from '@client/src/components/ui/card';
import { Skeleton } from '@client/src/components/ui/skeleton';

interface ProtectedPurchaseRouteProps {
  children: ReactNode;
}

const ProtectedPurchaseRoute = ({ children }: ProtectedPurchaseRouteProps) => {
  const { ability, isLoading: authLoading } = useAuth();
  const [activity, setActivity] = useState<PurchaseActivityView | null>(null);
  const [activityLoading, setActivityLoading] = useState<boolean>(true);
  const [activityError, setActivityError] = useState<boolean>(false);

  const loadActivity = useCallback(async (): Promise<void> => {
    try {
      setActivityLoading(true);
      setActivityError(false);
      setActivity(await purchase.getPurchaseActivity());
    } catch {
      setActivityError(true);
    } finally {
      setActivityLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadActivity();
  }, [loadActivity]);

  if (authLoading) {
    return <Skeleton className="mx-auto mt-16 h-64 max-w-2xl rounded-3xl" />;
  }

  const isAdmin: boolean = ability.can('purchase_ops_admin', ROLE_SUBJECT);
  if (isAdmin) return <>{children}</>;

  if (activityLoading) {
    return <Skeleton className="mx-auto mt-16 h-64 max-w-2xl rounded-3xl" />;
  }

  if (activityError || !activity) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20">
        <Card className="rounded-3xl border-[#08a7b4]/20 text-center shadow-sm">
          <CardContent className="space-y-4 py-12">
            <h1 className="text-2xl font-semibold text-primary">暂时无法确认活动状态</h1>
            <p className="text-muted-foreground">请检查网络后重试，系统不会在状态不明时开放下单。</p>
            <Button type="button" variant="outline" onClick={() => void loadActivity()}>
              <RefreshCw />重新加载
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!activity.enabled) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:py-24">
        <Card className="overflow-hidden rounded-[2rem] border-[#08a7b4]/20 bg-gradient-to-br from-[#edf9f7] via-white to-[#f6fafb] shadow-lg shadow-[#075b67]/5">
          <CardContent className="px-6 py-14 text-center sm:px-12 sm:py-16">
            <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-[#08a7b4] text-white shadow-lg shadow-[#08a7b4]/20">
              <Clock3 className="size-8" />
            </div>
            <p className="brand-eyebrow mt-7 text-xs font-semibold text-[#0797a3]">
              EMPLOYEE PRIVATE SALE · CLOSED
            </p>
            <h1 className="brand-display mt-3 text-3xl font-semibold text-primary sm:text-4xl">
              本期员工内购已结束
            </h1>
            <p className="mx-auto mt-4 max-w-xl leading-7 text-muted-foreground">
              感谢你的关注，本期商品选购与订单登记现已关闭。下一期开放时间请留意公司通知，
              如有订单问题可联系内购运营管理员。
            </p>
            <div className="mx-auto mt-8 flex w-fit items-center gap-2 rounded-full border border-[#08a7b4]/15 bg-white px-4 py-2 text-sm text-[#42636a] shadow-sm">
              <ShieldCheck className="size-4 text-[#08a7b4]" />
              已有订单与库存记录仍由运营人员安全保留
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isEmployee: boolean = ability.can('purchase_employee', ROLE_SUBJECT);
  if (!isEmployee) {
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
