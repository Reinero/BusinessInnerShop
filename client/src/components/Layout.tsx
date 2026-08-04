import { Boxes, ReceiptText, ShoppingBag, Sparkles } from 'lucide-react';
import { CanRole } from '@lark-apaas/client-toolkit/auth';
import { useCurrentUserProfile } from '@lark-apaas/client-toolkit/hooks/useCurrentUserProfile';
import { NavLink, Outlet } from 'react-router-dom';

import brandLogo from '@client/src/assets/brand/logo-expressions.png';
import { Image } from '@client/src/components/ui/image';
import { Avatar, AvatarFallback, AvatarImage } from '@client/src/components/ui/avatar';

const linkClassName = ({ isActive }: { isActive: boolean }): string => [
  'brand-nav-link inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
  isActive
    ? 'brand-nav-link-active bg-secondary/80 text-primary'
    : 'text-muted-foreground hover:bg-secondary/60 hover:text-primary',
].join(' ');

const Layout = () => {
  const userInfo = useCurrentUserProfile();
  const displayName: string = userInfo?.name || '飞书员工';
  const avatarUrl: string = userInfo?.avatar || userInfo?.userAvatar || '';

  return (
    <div className="min-h-screen text-foreground">
      <header className="brand-header sticky top-0 z-40 border-b backdrop-blur-xl">
        <div className="bg-primary px-4 py-1.5 text-center text-[11px] tracking-[0.16em] text-primary-foreground/88 sm:text-xs">
          <span className="inline-flex items-center gap-2"><Sparkles className="size-3.5 text-[#5ee3df]" />EMPLOYEE PRIVILEGE · 爱碧生员工专属内购</span>
        </div>
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-8">
          <NavLink to="/" className="flex min-w-0 items-center gap-3" aria-label="爱碧生员工内购首页">
            <Image
              src={brandLogo}
              alt="LE EXPRESSIONS 爱碧生"
              className="h-11 w-auto max-w-44 object-contain sm:h-12 sm:max-w-52"
            />
            <span className="hidden border-l border-border pl-3 md:block">
              <span className="block text-sm font-semibold tracking-wide text-primary">员工内购</span>
              <span className="block text-[11px] text-muted-foreground">INTERNAL SHOP</span>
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

          <div className="order-2 flex items-center gap-2 rounded-full border border-[#0aa8b4]/20 bg-[#e8f8f6] py-1.5 pl-1.5 pr-3 text-sm text-primary shadow-sm sm:order-3">
            <Avatar className="size-8 border-2 border-white shadow-sm">
              <AvatarImage src={avatarUrl} alt={`${displayName}的头像`} />
              <AvatarFallback className="bg-primary text-xs font-semibold text-white">
                {displayName.slice(0, 1)}
              </AvatarFallback>
            </Avatar>
            <span className="max-w-32 truncate">{displayName}</span>
          </div>
        </div>
      </header>
      <main className="brand-main mx-auto max-w-[1480px] px-4 py-6 lg:px-8 lg:py-9">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
