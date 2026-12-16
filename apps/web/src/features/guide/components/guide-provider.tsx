'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Suspense,
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  WEB_GUIDE_TOURS,
  getWebTourSteps,
  guideStorageKey,
  parseSeenTours,
  resolveWebTourForPath,
  serializeSeenTours,
  type GuideRoleContext,
  type WebGuideStep,
  type WebGuideTourId,
} from '@seedgw/contracts/guide';
import { GuideSpotlight } from './guide-spotlight';

type ActiveTour = {
  id: WebGuideTourId;
  title: string;
  steps: readonly WebGuideStep[];
  index: number;
};

type GuideContextValue = {
  state: {
    activeTour: ActiveTour | null;
    currentTourId: WebGuideTourId | null;
    seenTours: ReadonlySet<string>;
  };
  actions: {
    startCurrentTour: () => void;
    startTourForPage: (tourId: WebGuideTourId) => void;
    resetAllTours: () => void;
  };
  meta: {
    employeeCode: string;
    roleContext: GuideRoleContext;
  };
};

const GuideContext = createContext<GuideContextValue | null>(null);

export function useGuide(): GuideContextValue {
  const value = use(GuideContext);
  if (!value) throw new Error('useGuide phai nam trong GuideProvider.');
  return value;
}

function hasVisibleTarget(target: string | null): boolean {
  if (target === null) return true;
  const elements = document.querySelectorAll<HTMLElement>(`[data-guide="${target}"]`);
  for (const element of elements) {
    const rect = element.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return true;
  }
  return false;
}

/** Chỉ giữ những bước có phần tử đang hiện trên màn hình để khung khoét sáng không bị lệch. */
function filterMountedSteps(steps: readonly WebGuideStep[]): WebGuideStep[] {
  return steps.filter((step) => hasVisibleTarget(step.target));
}

function readSeenFromStorage(key: string): ReadonlySet<string> {
  try {
    return parseSeenTours(window.localStorage.getItem(key));
  } catch {
    return new Set();
  }
}

function writeSeenToStorage(key: string, seen: ReadonlySet<string>): void {
  try {
    window.localStorage.setItem(key, serializeSeenTours(seen));
  } catch {
    // Trình duyệt chặn lưu cục bộ thì vẫn chạy hướng dẫn trong phiên hiện tại.
  }
}

/** Tách riêng useSearchParams trong Suspense để không làm chậm hay lỗi build Next.js App Router. */
function GuideAutoLauncher({
  hydrated,
  currentTourId,
  pathname,
  roleContext,
  seenTours,
  resetEpoch,
  onOpen,
}: {
  hydrated: boolean;
  currentTourId: WebGuideTourId | null;
  pathname: string;
  roleContext: GuideRoleContext;
  seenTours: ReadonlySet<string>;
  resetEpoch: number;
  onOpen: (tour: ActiveTour) => void;
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const autoTriggeredRef = useRef<string | null>(null);

  useEffect(() => {
    autoTriggeredRef.current = null;
  }, [pathname, resetEpoch]);

  useEffect(() => {
    if (!hydrated || !currentTourId) return;
    const forced = searchParams.get('huong-dan') === '1';
    const alreadySeen = seenTours.has(currentTourId);
    if (!forced && alreadySeen) return;
    const triggerKey = `${pathname}:${resetEpoch}:${forced ? 'forced' : 'auto'}`;
    if (autoTriggeredRef.current === triggerKey) return;

    let attempts = 0;
    const maxAttempts = 10;
    let timerId = 0;

    const tryLaunch = () => {
      attempts += 1;
      const candidates = getWebTourSteps(currentTourId, roleContext);
      const mounted = filterMountedSteps(candidates);
      // Đợi phần dữ liệu bọc Suspense tải xong trước khi mở, tránh chỉ thấy mỗi thanh menu.
      const hasPageSpecificTarget = mounted.some(
        (step) =>
          step.target !== 'top-nav' &&
          step.target !== 'user-menu' &&
          step.target !== 'guide-trigger',
      );
      if (mounted.length > 0 && (hasPageSpecificTarget || attempts >= maxAttempts)) {
        autoTriggeredRef.current = triggerKey;
        const tour = WEB_GUIDE_TOURS[currentTourId];
        onOpen({ id: currentTourId, title: tour.title, steps: mounted, index: 0 });
        if (forced) {
          const cleaned = new URLSearchParams(searchParams.toString());
          cleaned.delete('huong-dan');
          const query = cleaned.toString();
          router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
        }
        return;
      }
      if (attempts < maxAttempts) {
        timerId = window.setTimeout(tryLaunch, 300);
      }
    };

    timerId = window.setTimeout(tryLaunch, 450);
    return () => window.clearTimeout(timerId);
  }, [
    currentTourId,
    hydrated,
    onOpen,
    pathname,
    resetEpoch,
    roleContext,
    router,
    searchParams,
    seenTours,
  ]);

  return null;
}

type GuideProviderProps = {
  employeeCode: string;
  isTeamViewer: boolean;
  hasAdminAccess: boolean;
  children: ReactNode;
};

export function GuideProvider({
  employeeCode,
  isTeamViewer,
  hasAdminAccess,
  children,
}: GuideProviderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const storageKey = useMemo(() => guideStorageKey(employeeCode), [employeeCode]);
  const roleContext = useMemo<GuideRoleContext>(
    () => ({ isTeamViewer, hasAdminAccess }),
    [isTeamViewer, hasAdminAccess],
  );

  const [seenTours, setSeenTours] = useState<ReadonlySet<string>>(() => new Set());
  const [hydrated, setHydrated] = useState(false);
  const [activeTour, setActiveTour] = useState<ActiveTour | null>(null);
  const [resetEpoch, setResetEpoch] = useState(0);

  const currentTourId = useMemo(() => resolveWebTourForPath(pathname), [pathname]);

  useEffect(() => {
    setSeenTours(readSeenFromStorage(storageKey));
    setHydrated(true);
  }, [storageKey]);

  // Chuyển sang trang khác thì đóng tour cũ.
  useEffect(() => {
    setActiveTour(null);
  }, [pathname]);

  const markSeen = useCallback(
    (tourId: WebGuideTourId) => {
      setSeenTours((prev) => {
        if (prev.has(tourId)) return prev;
        const next = new Set(prev);
        next.add(tourId);
        writeSeenToStorage(storageKey, next);
        return next;
      });
    },
    [storageKey],
  );

  const launchTour = useCallback(
    (tourId: WebGuideTourId) => {
      const tour = WEB_GUIDE_TOURS[tourId];
      const candidates = getWebTourSteps(tourId, roleContext);
      const mounted = filterMountedSteps(candidates);
      if (mounted.length === 0) return false;
      setActiveTour({ id: tourId, title: tour.title, steps: mounted, index: 0 });
      return true;
    },
    [roleContext],
  );

  const startCurrentTour = useCallback(() => {
    if (!currentTourId) return;
    launchTour(currentTourId);
  }, [currentTourId, launchTour]);

  const startTourForPage = useCallback(
    (tourId: WebGuideTourId) => {
      const tour = WEB_GUIDE_TOURS[tourId];
      if (currentTourId === tourId) {
        launchTour(tourId);
        return;
      }
      router.push(`${tour.path}?huong-dan=1`);
    },
    [currentTourId, launchTour, router],
  );

  const resetAllTours = useCallback(() => {
    const empty = new Set<string>();
    setSeenTours(empty);
    writeSeenToStorage(storageKey, empty);
    setResetEpoch((value) => value + 1);
  }, [storageKey]);

  const closeAndMarkSeen = useCallback(() => {
    setActiveTour((current) => {
      if (current) markSeen(current.id);
      return null;
    });
  }, [markSeen]);

  const value = useMemo<GuideContextValue>(
    () => ({
      state: { activeTour, currentTourId, seenTours },
      actions: { startCurrentTour, startTourForPage, resetAllTours },
      meta: { employeeCode, roleContext },
    }),
    [
      activeTour,
      currentTourId,
      employeeCode,
      resetAllTours,
      roleContext,
      seenTours,
      startCurrentTour,
      startTourForPage,
    ],
  );

  return (
    <GuideContext value={value}>
      {children}
      <Suspense fallback={null}>
        <GuideAutoLauncher
          hydrated={hydrated}
          currentTourId={currentTourId}
          pathname={pathname}
          roleContext={roleContext}
          seenTours={seenTours}
          resetEpoch={resetEpoch}
          onOpen={setActiveTour}
        />
      </Suspense>
      {activeTour ? (
        <GuideSpotlight
          tourTitle={activeTour.title}
          steps={activeTour.steps}
          stepIndex={activeTour.index}
          onPrev={() =>
            setActiveTour((current) =>
              current ? { ...current, index: Math.max(0, current.index - 1) } : null,
            )
          }
          onNext={() =>
            setActiveTour((current) =>
              current
                ? { ...current, index: Math.min(current.steps.length - 1, current.index + 1) }
                : null,
            )
          }
          onGoTo={(index) =>
            setActiveTour((current) =>
              current
                ? { ...current, index: Math.max(0, Math.min(current.steps.length - 1, index)) }
                : null,
            )
          }
          onSkip={closeAndMarkSeen}
          onFinish={closeAndMarkSeen}
        />
      ) : null}
    </GuideContext>
  );
}
