import { Boxes, ReceiptText, ShoppingBag, UserRound } from 'lucide-react';
import { CanRole } from '@lark-apaas/client-toolkit/auth';
import { useCurrentUserProfile } from '@lark-apaas/client-toolkit/hooks/useCurrentUserProfile';
import { NavLink, Outlet } from 'react-router-dom';

const linkClassName = ({ isActive }: { isActive: boolean }): string => [
  'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
  isActive
    ? 'bg-primary text-primary-foreground'
    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
].join(' ');

const Layout = () => {
  const userInfo = useCurrentUserProfile();
  const displayName: string = userInfo?.name || '飞书员工';

  return (
    <div className="min-h-screen bg-muted/30 text-foreground">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-8">
          <NavLink to="/" className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <ShoppingBag className="size-5" />
            </span>
            <span>
              <span className="block text-base font-semibold">员工内购</span>
              <span className="block text-xs text-muted-foreground">低价好物 · 库存实时锁定</span>
            </span>
          </NavLink>

          <nav className="order-3 flex w-full items-center gap-1 overflow-x-auto sm:order-2 sm:w-auto">
            <NavLink to="/" end className={linkClassName}>
              <ShoppingBag />
              选购
            </NavLink>
            <NavLink to="/orders" className={linkClassName}>
              <ReceiptText />
              我的订单
            </NavLink>
            <CanRole roles={['purchase_ops_admin']} fallback={null}>
              <NavLink to="/operations" className={linkClassName}>
                <Boxes />
                运营台
              </NavLink>
            </CanRole>
          </nav>

          <div className="order-2 flex items-center gap-2 rounded-full border bg-card px-3 py-2 text-sm sm:order-3">
            <UserRound className="size-4 text-primary" />
            <span className="max-w-32 truncate">{displayName}</span>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1440px] px-4 py-6 lg:px-8 lg:py-8">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
