'use client';

import { usePathname } from 'next/navigation';
import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';

type Override = { path: string; href: string };

type BackTargetContextValue = {
  state: { override: Override | null };
  actions: { set: (value: Override | null) => void };
  meta: Record<string, never>;
};

const BackTargetContext = createContext<BackTargetContextValue | null>(null);

/** Giữ đích riêng cho mũi tên quay lại ở thanh đầu trang khi trang con cần về đúng tab hoặc bộ lọc. */
export function BackTargetProvider({ children }: { children: ReactNode }) {
  const [override, setOverride] = useState<Override | null>(null);
  const value = useMemo<BackTargetContextValue>(
    () => ({ state: { override }, actions: { set: setOverride }, meta: {} }),
    [override],
  );
  return <BackTargetContext value={value}>{children}</BackTargetContext>;
}

/** Đặt trong trang con để mũi tên quay lại về `href` thay vì trang menu chứa nó. */
export function BackTarget({ href }: { href: string }) {
  const context = use(BackTargetContext);
  const pathname = usePathname();
  const set = context?.actions.set;

  useEffect(() => {
    if (!set) return;
    set({ path: pathname, href });
    return () => set(null);
  }, [set, pathname, href]);

  return null;
}

/** Đích riêng của trang đang mở, null khi trang không đặt. */
export function useBackTargetOverride(pathname: string): string | null {
  const override = use(BackTargetContext)?.state.override;
  return override && override.path === pathname ? override.href : null;
}
