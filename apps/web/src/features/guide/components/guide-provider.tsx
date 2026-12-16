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
  legacyGuideStorageKey,
  parseSeenTours,
  resolveWebTourForPath,
  serializeSeenTours,
  type GuideId,
  type GuideRoleContext,
  type WebGuideStep,
  type WebGuideTourId,
} from '@seedgw/contracts/guide';
import { markGuideSeenAction } from '@/server/actions/guide';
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
    seenTours: ReadonlySet<GuideId>;
  };
  actions: {
    startCurrentTour: () => void;
    startTourForPage: (tourId: WebGuideTourId) => void;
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

function readSeenFromStorage(key: string): ReadonlySet<GuideId> {
  try {
    return parseSeenTours(window.localStorage.getItem(key));
  } catch {
    return new Set();
  }
}

function writeSeenToStorage(key: string, seen: ReadonlySet<GuideId>): void {
  try {
    window.localStorage.setItem(key, serializeSeenTours(seen));
  } catch {
    // Trình duyệt chặn lưu cục bộ thì vẫn chạy hướng dẫn trong phiên hiện tại.
  }
}

/** Tách riêng useSearchParams trong Suspense để không làm chậm hay lỗi build Next.js App Router. */
function GuideAutoLauncher({
  hydrated,
  autoLaunch,
  currentTourId,
  pathname,
  roleContext,
  seenTours,
  onOpen,
}: {
  hydrated: boolean;
  autoLaunch: boolean;
  currentTourId: WebGuideTourId | null;
  pathname: string;
  roleContext: GuideRoleContext;
  seenTours: ReadonlySet<GuideId>;
  onOpen: (tour: ActiveTour, auto: boolean) => void;
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const autoTriggeredRef = useRef<string | null>(null);

  useEffect(() => {
    autoTriggeredRef.current = null;
  }, [pathname]);

  useEffect(() => {
    if (!hydrated || !currentTourId) return;
    // ?huong-dan=1 chỉ có khi người dùng tự bấm mở hướng dẫn của trang khác.
    const forced = searchParams.get('huong-dan') === '1';
    if (!forced && (!autoLaunch || seenTours.has(currentTourId))) return;
    const triggerKey = `${pathname}:${forced ? 'forced' : 'auto'}`;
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
        onOpen({ id: currentTourId, title: tour.title, steps: mounted, index: 0 }, !forced);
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
    autoLaunch,
    currentTourId,
    hydrated,
    onOpen,
    pathname,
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
  /** Danh sách đã tự hiện, đọc từ máy chủ; null khi không đọc được (khi đó không tự mở). */
  seenOnServer: readonly GuideId[] | null;
  /** false khi đang xem dưới tên người khác: không tự mở, không ghi đã xem thay người đó. */
  canAutoLaunch: boolean;
  children: ReactNode;
};

/**
 * Hướng dẫn tương tác chỉ tự mở đúng một lần cho mỗi trang của mỗi tài khoản: ghi đã xem ngay khi mở (máy
 * chủ và bộ nhớ trình duyệt), nên tải lại, đóng giữa chừng, đổi máy hay xoá bộ nhớ đều không hiện lại.
 * Sau đó chỉ mở khi người dùng bấm nút Hướng dẫn hoặc vào trang Hướng dẫn sử dụng.
 */
export function GuideProvider({
  employeeCode,
  isTeamViewer,
  hasAdminAccess,
  seenOnServer,
  canAutoLaunch,
  children,
}: GuideProviderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const storageKey = useMemo(() => legacyGuideStorageKey(employeeCode), [employeeCode]);
  const roleContext = useMemo<GuideRoleContext>(
    () => ({ isTeamViewer, hasAdminAccess }),
    [isTeamViewer, hasAdminAccess],
  );

  const [seenTours, setSeenTours] = useState<ReadonlySet<GuideId>>(
    () => new Set(seenOnServer ?? []),
  );
  const [hydrated, setHydrated] = useState(false);
  const [activeTour, setActiveTour] = useState<ActiveTour | null>(null);
  const autoLaunch = canAutoLaunch && seenOnServer !== null;

  const currentTourId = useMemo(() => resolveWebTourForPath(pathname), [pathname]);

  // Gộp danh sách máy chủ với bản trong trình duyệt; tour chỉ có ở trình duyệt (xem từ bản 11/12) thì ghi lên máy chủ.
  useEffect(() => {
    const server = new Set(seenOnServer ?? []);
    const local = readSeenFromStorage(storageKey);
    const merged = new Set<GuideId>([...server, ...local]);
    setSeenTours(merged);
    if (canAutoLaunch) {
      writeSeenToStorage(storageKey, merged);
      if (seenOnServer !== null) {
        for (const id of local) {
          if (!server.has(id)) void markGuideSeenAction({ guideId: id }).catch(() => undefined);
        }
      }
    }
    setHydrated(true);
    // Chỉ chạy khi đổi tài khoản; danh sách máy chủ chỉ dùng làm giá trị đầu.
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
      void markGuideSeenAction({ guideId: tourId }).catch(() => undefined);
    },
    [storageKey],
  );

  // Ghi đã xem ngay lúc tự mở, không đợi bấm Xong hay Bỏ qua.
  const openTour = useCallback(
    (tour: ActiveTour, auto: boolean) => {
      setActiveTour(tour);
      if (auto) markSeen(tour.id);
    },
    [markSeen],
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

  const closeTour = useCallback(() => setActiveTour(null), []);

  const value = useMemo<GuideContextValue>(
    () => ({
      state: { activeTour, currentTourId, seenTours },
      actions: { startCurrentTour, startTourForPage },
      meta: { employeeCode, roleContext },
    }),
    [
      activeTour,
      currentTourId,
      employeeCode,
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
          autoLaunch={autoLaunch}
          currentTourId={currentTourId}
          pathname={pathname}
          roleContext={roleContext}
          seenTours={seenTours}
          onOpen={openTour}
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
          onSkip={closeTour}
          onFinish={closeTour}
        />
      ) : null}
    </GuideContext>
  );
}
