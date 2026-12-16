'use client';

import {
  CheckCircle2,
  Download,
  Play,
  PlayCircle,
  RotateCcw,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { useRef, useState } from 'react';
import {
  GUIDE_VIDEO_CHAPTERS,
  MOBILE_GUIDE_STEPS,
  getWebTourSteps,
  listAvailableWebTours,
} from '@seedgw/contracts/guide';
import { StatusBadge } from '@seedgw/ui/status-badge';
import { useGuide } from './guide-provider';

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

type GuideCenterProps = {
  /** Đường dẫn file video HDSD (PA1) nếu đã dựng xong trong public/hdsd. */
  videoSrc: string | null;
  videoFileName: string | null;
};

/**
 * Trung tâm Hướng dẫn sử dụng kết hợp cả 2 phương án:
 * - PA2: Khởi chạy hướng dẫn tương tác trực tiếp (spotlight từng phần) cho từng trang web và xem 6 bước app.
 * - PA1: Trình phát Video HDSD đầy đủ kèm mục lục nhảy nhanh tới từng thao tác và nút tải về.
 */
export function GuideCenter({ videoSrc, videoFileName }: GuideCenterProps) {
  const { state, actions, meta } = useGuide();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [activeChapterId, setActiveChapterId] = useState(GUIDE_VIDEO_CHAPTERS[0]?.id ?? 'intro');
  const [resetNotice, setResetNotice] = useState(false);

  const webTours = listAvailableWebTours(meta.roleContext);

  function jumpToChapter(chapterId: string, startSec: number) {
    setActiveChapterId(chapterId);
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = startSec;
    void video.play().catch(() => undefined);
  }

  function handleTimeUpdate() {
    const video = videoRef.current;
    if (!video) return;
    const now = video.currentTime;
    for (let i = GUIDE_VIDEO_CHAPTERS.length - 1; i >= 0; i -= 1) {
      const ch = GUIDE_VIDEO_CHAPTERS[i];
      if (ch && now >= ch.startSec) {
        if (ch.id !== activeChapterId) setActiveChapterId(ch.id);
        break;
      }
    }
  }

  return (
    <div className="mt-5 grid gap-6">
      {/* Phương án 2: Hướng dẫn tương tác trực tiếp theo từng trang Website */}
      <section className="tech-panel tech-reveal rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone="brand">Phương án 2</StatusBadge>
              <span className="text-xs font-bold text-text-muted uppercase">
                Tự bật khi vào lần đầu
              </span>
            </div>
            <h2 className="mt-2 text-lg font-bold text-brand">
              Hướng dẫn tương tác trực tiếp trên từng trang Website
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Khi tài khoản truy cập lần đầu vào mỗi trang (Check-in, Tổng hợp, Bản đồ, Hỗ trợ, Hồ
              sơ...), hệ thống tự khoét sáng từng khu vực và giải thích thao tác ngay trên màn hình.
              Bấm nút bên dưới để chạy lại bất kỳ trang nào.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                actions.resetAllTours();
                setResetNotice(true);
              }}
              className="tech-btn-outline inline-flex h-9.5 items-center gap-1.5 rounded-xl px-4 text-sm font-bold"
            >
              <RotateCcw size={15} aria-hidden />
              Bật lại chế độ lần đầu cho tất cả trang
            </button>
          </div>
        </div>

        {resetNotice ? (
          <p className="mt-4 rounded-xl border border-tech-emerald/30 bg-tech-mint-soft/70 px-4 py-2.5 text-sm font-bold text-brand">
            Đã đặt lại trạng thái hướng dẫn cho tài khoản {meta.employeeCode}. Lần tới bạn mở bất kỳ
            trang nào, hướng dẫn tương tác sẽ tự động hiện lên.
          </p>
        ) : null}

        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {webTours.map((tour) => {
            const steps = getWebTourSteps(tour.id, meta.roleContext);
            const seen = state.seenTours.has(tour.id);
            return (
              <div
                key={tour.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-4 shadow-xs transition-all hover:border-tech-emerald/50 hover:shadow-md"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-tech-emerald uppercase">
                      {steps.length} bước hướng dẫn
                    </span>
                    {seen ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-tech-mint-soft px-2.5 py-0.5 text-xs font-bold text-brand">
                        <CheckCircle2 size={13} aria-hidden />
                        Đã xem
                      </span>
                    ) : (
                      <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-bold text-text">
                        Chưa xem
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-brand">{tour.title}</h3>
                  <p className="text-sm text-text-muted">{tour.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => actions.startTourForPage(tour.id)}
                  className="tech-btn-primary inline-flex h-9.5 w-full items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-bold"
                >
                  <Sparkles size={15} aria-hidden />
                  {seen ? 'Xem lại hướng dẫn trang này' : 'Mở trang và bắt đầu hướng dẫn'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Phương án 1: Video hướng dẫn toàn bộ thao tác */}
      <section className="tech-panel tech-reveal tech-delay-1 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone="brand">Phương án 1</StatusBadge>
              <span className="text-xs font-bold text-text-muted uppercase">
                8 phần, thao tác App và Website
              </span>
            </div>
            <h2 className="mt-2 text-lg font-bold text-brand">
              Video hướng dẫn toàn bộ thao tác SeedGW
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Xem liền mạch từ bước đăng nhập, chụp ảnh check-in trên điện thoại tới theo dõi bản đồ
              và đọc báo cáo Tổng hợp trên website. Bấm từng phần bên phải để tua thẳng tới thao tác
              cần xem.
            </p>
          </div>
          {videoSrc && videoFileName ? (
            <a
              href={videoSrc}
              download={videoFileName}
              className="tech-btn-outline inline-flex h-9.5 items-center gap-1.5 rounded-xl px-4 text-sm font-bold"
            >
              <Download size={15} aria-hidden />
              Tải video HDSD
            </a>
          ) : null}
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
          <div className="overflow-hidden rounded-2xl border border-border bg-brand/5">
            {videoSrc ? (
              <video
                ref={videoRef}
                controls
                playsInline
                preload="metadata"
                onTimeUpdate={handleTimeUpdate}
                className="aspect-video w-full bg-text object-contain"
              >
                <source src={videoSrc} />
                Trình duyệt chưa hỗ trợ phát video trực tiếp. Hãy bấm Tải video HDSD ở trên.
              </video>
            ) : (
              <div className="flex aspect-video flex-col items-center justify-center gap-2 p-6 text-center">
                <PlayCircle size={40} className="text-brand" aria-hidden />
                <p className="font-bold text-brand">Video HDSD đang được tạo</p>
                <p className="max-w-md text-sm text-text-muted">
                  Bạn có thể trải nghiệm ngay Hướng dẫn tương tác từng trang ở phía trên trong lúc
                  video hoàn tất.
                </p>
              </div>
            )}
          </div>

          <div className="grid max-h-[420px] content-start gap-2 overflow-y-auto pr-1">
            <h3 className="text-sm font-bold text-brand uppercase">Mục lục theo thao tác</h3>
            {GUIDE_VIDEO_CHAPTERS.map((chapter) => {
              const active = chapter.id === activeChapterId;
              return (
                <button
                  key={chapter.id}
                  type="button"
                  disabled={!videoSrc}
                  onClick={() => jumpToChapter(chapter.id, chapter.startSec)}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-all disabled:cursor-default disabled:opacity-75 ${
                    active
                      ? 'border-tech-emerald bg-tech-mint-soft/75 shadow-xs'
                      : 'border-border bg-surface hover:border-tech-emerald/50 hover:bg-tech-tint/70'
                  }`}
                >
                  <span
                    className={`mt-0.5 inline-flex h-6 flex-none items-center gap-1 rounded-md px-2 text-xs font-bold ${
                      active ? 'bg-brand text-primary-foreground' : 'bg-brand-soft text-brand'
                    }`}
                  >
                    <Play size={11} aria-hidden />
                    {formatClock(chapter.startSec)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-text">{chapter.label}</span>
                    <span className="mt-0.5 block text-xs text-text-muted">{chapter.summary}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Tóm tắt 6 bước tương tác trên App điện thoại */}
      <section className="tech-panel tech-reveal tech-delay-2 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2.5 border-b border-border/70 pb-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-tech-mint-soft text-brand">
            <Smartphone size={18} aria-hidden />
          </span>
          <div>
            <h2 className="text-lg font-bold text-brand">Hướng dẫn 6 bước trên App điện thoại</h2>
            <p className="text-sm text-text-muted">
              App SeedGW tự hiện các bước này ngay lần đầu đăng nhập. Cần xem lại thì bấm nút Hướng
              dẫn trên thanh xanh hoặc vào tab Tôi.
            </p>
          </div>
        </div>

        <ol className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {MOBILE_GUIDE_STEPS.map((step, index) => (
            <li
              key={step.id}
              className="grid content-start gap-2 rounded-2xl border border-border bg-surface p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-full bg-tech-mint-soft px-2.5 py-0.5 text-xs font-bold text-brand">
                  Bước {index + 1}: {step.badge}
                </span>
              </div>
              <h3 className="text-base font-bold text-text">{step.title}</h3>
              <p className="text-sm text-text-muted">{step.description}</p>
              <p className="rounded-xl bg-tech-tint/80 px-3 py-2 text-xs text-brand">{step.tip}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
