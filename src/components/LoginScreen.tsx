import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { validateServantLogin } from '../utils/majalisLogic';
import { PWAInstallButton } from './PWAInstallControl';

interface LoginScreenProps {
  onLoginSuccess: (servantName: string) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateServantLogin(name, false);
    setError(check.error || 'يرجى الضغط على عبارة "اللهم عجل لوليك الفرج" لإتمام الدخول.');
  };

  const handleSalawatConfirm = () => {
    const check = validateServantLogin(name, true);
    if (!check.valid || !check.normalizedName) {
      setError(check.error || 'يرجى كتابة الاسم أولاً.');
      return;
    }
    setError(null);
    onLoginSuccess(check.normalizedName);
  };

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#FAF8F5] px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-[#E7E2D8] bg-white p-7 sm:p-9 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0F5132] text-[#E5C158] shadow-sm">
            <img
              src="/icon.svg"
              alt="شعار مجالس بابل"
              className="h-12 w-12 rounded-xl"
              referrerPolicy="no-referrer"
            />
          </div>

          <h1 className="font-display mt-5 text-3xl font-bold tracking-tight text-[#1A1816]">
            مجالس بابل
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#6B655C]">
            منصة خدام أهل البيت (عليهم السلام) في محافظة بابل لتصفح ومشاركة بوسترات المجالس والمناسبات الحسينية.
          </p>
        </div>

        <form onSubmit={handleFormSubmit} className="mt-7 space-y-5" noValidate>
          <div>
            <label
              htmlFor="servant-name-input"
              className="block text-sm font-medium text-[#1A1816]"
            >
              اسم الخادم أو الكنية
            </label>
            <input
              id="servant-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="مثال: أبو علي الحلي أو موكب أنصار الحسين"
              autoComplete="name"
              maxLength={50}
              className="mt-2 block w-full min-h-[48px] rounded-xl border border-[#D8D1C5] bg-[#FAF8F5] px-4 py-3 text-base text-[#1A1816] placeholder:text-[#8E877C] focus:border-[#0F5132] focus:bg-white focus:outline-none"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-[#F2C6C6] bg-[#FDF2F2] px-4 py-3 text-sm font-medium text-[#9B1C1C]"
            >
              {error}
            </p>
          )}

          <div className="pt-1">
            <button
              type="button"
              onClick={handleSalawatConfirm}
              className="group flex w-full min-h-[54px] items-center justify-center gap-3 rounded-2xl bg-[#0F5132] px-5 py-3.5 text-white transition-all hover:bg-[#0B3D26] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132]"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#E5C158]/60 bg-[#0B3D26] text-[#E5C158]">
                <Check className="h-3.5 w-3.5" />
              </span>
              <span className="font-display text-xl font-bold tracking-wide">
                اللهم عجل لوليك الفرج
              </span>
            </button>
            <p className="mt-2.5 text-center text-xs text-[#6B655C]">
              اضغط على العبارة المباركة أعلاه لإتمام الدخول وحفظ اسمك تلقائياً
            </p>
          </div>
        </form>

        <div className="mt-7 flex justify-center border-t border-[#EFECE6] pt-5">
          <PWAInstallButton compact />
        </div>
      </div>
    </main>
  );
};
