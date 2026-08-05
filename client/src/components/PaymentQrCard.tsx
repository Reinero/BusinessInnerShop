import { ScanLine, ShieldCheck } from 'lucide-react';

import paymentQr from '@client/src/assets/brand/payment-qr.jpg';

interface PaymentQrCardProps {
  amountCents?: number;
  compact?: boolean;
}

const PaymentQrCard = ({ amountCents, compact = false }: PaymentQrCardProps) => (
  <div className={`overflow-hidden rounded-2xl border border-[#08a7b4]/20 bg-gradient-to-br from-[#edf9f7] via-white to-[#f5fafb] shadow-sm ${compact ? 'p-3' : 'p-5'}`}>
    <div className="flex items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#08a7b4] text-white shadow-sm"><ScanLine className="size-5" /></span>
      <div>
        <p className="font-semibold text-primary">爱碧生员工内购付款码</p>
        <p className="mt-0.5 text-xs text-muted-foreground">请核对应付金额后扫码付款</p>
      </div>
    </div>
    <a className={`mx-auto mt-4 block overflow-hidden rounded-2xl border-4 border-white bg-white shadow-md ring-1 ring-[#08a7b4]/15 ${compact ? 'max-w-44' : 'max-w-56'}`} href={paymentQr} target="_blank" rel="noreferrer" aria-label="打开付款二维码大图">
      <img className="aspect-square w-full object-contain" src={paymentQr} alt="爱碧生员工内购付款二维码" draggable={false} />
    </a>
    {typeof amountCents === 'number' && (
      <p className="brand-display mt-3 text-center text-2xl font-semibold text-primary">¥{(amountCents / 100).toFixed(2)}</p>
    )}
    <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-xs text-[#4e6d7d]"><ShieldCheck className="size-3.5 text-[#0797a3]" />付款后请上传截图作为订单凭证</p>
  </div>
);

export default PaymentQrCard;
