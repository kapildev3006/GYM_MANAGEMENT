"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

interface StickyRevealContextValue {
  revealed: boolean;
  headerHeight: number;
  setHeaderHeight: (height: number) => void;
}

const StickyRevealContext = createContext<StickyRevealContextValue>({
  revealed: false,
  headerHeight: 0,
  setHeaderHeight: () => {},
});

export function useStickyReveal() {
  return useContext(StickyRevealContext);
}

/**
 * Tracks scroll direction on the nearest `<main>` scroll container:
 * scrolling down lets `StickyHeaderBar` scroll away while keeping `StickyTableHeader`
 * pinned at `top: 0`; scrolling up immediately reveals `StickyHeaderBar` above it.
 */
export function StickyScrollPage({
  children,
  className = "shrink-0 space-y-5 pb-4",
}: {
  children: ReactNode;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(0);

  useEffect(() => {
    const scrollEl = containerRef.current?.closest("main");
    if (!scrollEl) return;

    let lastScrollTop = scrollEl.scrollTop;

    const onScroll = () => {
      const current = scrollEl.scrollTop;
      const delta = current - lastScrollTop;
      lastScrollTop = current;

      if (current <= 12) {
        setRevealed(false);
        return;
      }

      if (delta < -3 && current > 32) {
        setRevealed(true);
      } else if (delta > 6) {
        setRevealed(false);
      }
    };

    scrollEl.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      scrollEl.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <StickyRevealContext.Provider
      value={{ revealed, headerHeight, setHeaderHeight }}
    >
      <div ref={containerRef} className={className}>
        {children}
      </div>
    </StickyRevealContext.Provider>
  );
}

/**
 * Wraps the page heading and filter toolbar. Scrolls out of view when scrolling
 * down, and immediately docks sticky at the top when scrolling up.
 */
export function StickyHeaderBar({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const { revealed, setHeaderHeight } = useStickyReveal();
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = barRef.current;
    if (!el) return;

    const updateHeight = () => {
      setHeaderHeight(Math.round(el.getBoundingClientRect().height));
    };
    updateHeight();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [setHeaderHeight]);

  return (
    <div
      ref={barRef}
      className={`-mx-5 px-5 pt-1 pb-3 lg:-mx-8 lg:px-8 ${
        revealed
          ? "sticky top-0 z-30 border-b border-[var(--border)]/70 bg-[var(--background)]/95 shadow-[0_6px_18px_rgba(0,0,0,0.06)] backdrop-blur-sm sticky-header-reveal"
          : "relative"
      } ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Table column header row that stays pinned to the top of the scroll viewport:
 * at `top: 0` when scrolling down, or right below the revealed `StickyHeaderBar`
 * when scrolling back up.
 */
export function StickyTableHeader({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const { revealed, headerHeight } = useStickyReveal();

  return (
    <div
      style={{ top: revealed ? `${headerHeight}px` : "0px" }}
      className={`sticky z-20 transition-[top] duration-150 ${className}`}
    >
      {children}
    </div>
  );
}
