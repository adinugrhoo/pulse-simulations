"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSim } from "@/engine/store";
import { cn } from "@/lib/cn";
import { inter } from "@/lib/fonts";
import { useMenu } from "@/menu/hooks";
import { isDemoMode } from "@/theme/store";
import { showCaption, useCaption } from "../demo/captions";
import { PROGRESSIVE_BLUR } from "../glass";
import { onPosReview } from "./events";
import { checkNumbers, elapsed, isOnline, ordersOf } from "./data";
import { PosCheckout } from "./PosCheckout";
import { PosDetail } from "./PosDetail";
import { PosFloor, type FloorTable } from "./PosFloor";

/** The POS screens are authored at the Figma frame size (1024 x 768, iPad landscape). */
const SCREEN = { w: 1024, h: 768 };
/** iPad bezel around the screen, and the room kept free around the device. */
const BEZEL = 26;
const MARGIN = 120;
const OUTER = { w: SCREEN.w + BEZEL * 2, h: SCREEN.h + BEZEL * 2 };
/** The iPad sits at 80% of the size that would fill the window, leaving room for the demo caption. */
const POS_SCALE = 0.8;

/** The tablet's "Starting the order" toast runs 5s with its chime; the POS comes up once it's gone. */
const AFTER_TOAST_MS = 5200;
/** The new table shows empty for a beat, then flips to seated. */
const SEAT_DELAY_MS = 1100;
const FADE_MS = 500;
/** Balance Due shows $0.00 for a beat before the POS goes back to the floor and clears the table. */
const SETTLED_MS = 1400;


/**
 * POS overlay: what the restaurant's own POS shows while Pulse runs the floor. After a table's
 * first order (guest or waiter) it comes up on an iPad over a dimmed, progressively blurred stage,
 * flips that table from empty to seated, and opens the check on tap. P shows or hides it, Esc
 * hides it.
 */
export function PosOverlay() {
  const tables = useSim((s) => s.tables);
  const orders = useSim((s) => s.orders);
  const menu = useMenu();

  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const [focusId, setFocusId] = useState<string>();
  const [detailId, setDetailId] = useState<string>();
  /** Drawn empty until the flip, so the seating plays out on screen. */
  const [holdId, setHoldId] = useState<string>();
  const [seatingId, setSeatingId] = useState<string>();
  const [banner, setBanner] = useState(true);
  const [seen, setSeen] = useState<Set<string>>(() => new Set());
  const [now, setNow] = useState(() => new Date());
  const [scale, setScale] = useState(1);
  /** Wall-clock time each table's first Pulse order reached the POS: its timer counts from here. */
  const [landedAt, setLandedAt] = useState<Record<string, number>>({});
  /** A table seated by its first order, waiting for the tablet's toast to finish. */
  const [pending, setPending] = useState<{ tableId: string; due: number }>();
  const [checkoutId, setCheckoutId] = useState<string>();
  /** Checkout just settled with TabSquare: Balance Due reads $0.00. */
  const [tendered, setTendered] = useState(false);
  /** Checks closed on the POS, per table: orders up to this tick no longer count there. */
  const [closed, setClosed] = useState<Record<string, number>>({});
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const show = useCallback(() => {
    setMounted(true);
    requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
  }, []);
  const hide = useCallback(() => {
    setShown(false);
    timers.current.push(setTimeout(() => setMounted(false), FADE_MS));
  }, []);

  const seat = useCallback(
    (tableId: string) => {
      setFocusId(tableId);
      setDetailId(undefined);
      setHoldId(tableId);
      show();
      timers.current.push(
        setTimeout(() => {
          setHoldId(undefined);
          setSeatingId(tableId);
          setBanner(true);
        }, SEAT_DELAY_MS),
        setTimeout(() => setSeatingId(undefined), SEAT_DELAY_MS + 1000),
      );
    },
    [show],
  );

  const review = useCallback(
    (tableId: string) => {
      setFocusId(tableId);
      setHoldId(undefined);
      setCheckoutId(undefined);
      setDetailId(tableId);
      show();
    },
    [show],
  );

  // a table's first order: once the tablet's toast and chime are done, bring the POS up on it
  useEffect(() => {
    // by object, not id: ids repeat when the scenario is reset and replayed
    const handled = new WeakSet(useSim.getState().signals);
    return useSim.subscribe((state) => {
      for (const s of state.signals) {
        if (handled.has(s)) continue;
        handled.add(s);
        if (s.device !== "tablet" || s.variant !== "new-order" || s.kind !== "alert") continue;
        // prototype mode explores freely: the POS only comes up on P
        if (!isDemoMode()) continue;
        const table = state.tables.find((t) => t.label === s.title);
        if (!table) continue;
        const at = Date.now();
        setLandedAt((prev) => ({ ...prev, [table.id]: at }));
        setPending({ tableId: table.id, due: at + AFTER_TOAST_MS });
      }
    });
  }, []);

  // Continue on the tablet's Payment Confirmed sheet: the POS opens that table's check
  useEffect(
    () =>
      onPosReview((tableId) => {
        if (!isDemoMode()) return;
        review(tableId);
        showCaption({
          title: "Staff goes to the POS and marks the table as paid",
          body: "Staff settles the table on the POS after reviewing the payment amount",
        });
      }),
    [review],
  );

  // kept in state, not just a timer, so a remount (Fast Refresh) still brings the POS up on time
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(() => {
      setPending(undefined);
      seat(pending.tableId);
      showCaption({ title: "Order is also sent to the POS" });
    }, Math.max(0, pending.due - Date.now()));
    return () => clearTimeout(t);
  }, [pending, seat]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // the demo caption moves to the middle, under the iPad, while the POS is up
  useEffect(() => useCaption.setState({ centered: shown }), [shown]);

  // P shows or hides the POS; Esc hides it
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      if (e.key.toLowerCase() === "p") {
        if (shown) hide();
        else {
          setHoldId(undefined);
          show();
        }
      } else if (e.key === "Escape" && shown) hide();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shown, show, hide]);

  // timers on the floor tick while the POS is up
  useEffect(() => {
    if (!mounted) return;
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [mounted]);

  useEffect(() => {
    const fit = () =>
      setScale(POS_SCALE * Math.min((window.innerWidth - MARGIN) / OUTER.w, (window.innerHeight - MARGIN) / OUTER.h, 1));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  // a check closed on the POS stays empty there until the table orders again
  const live = useMemo(
    () => orders.filter((o) => closed[o.tableId] === undefined || o.placedAtTick > closed[o.tableId]),
    [orders, closed],
  );
  const section = tables.find((t) => t.id === focusId)?.section ?? tables[0]?.section;
  const sectionTables = useMemo(() => tables.filter((t) => !section || t.section === section), [tables, section]);
  // the POS numbers checks per floor, as the waiter sees them on this section
  const checks = useMemo(() => checkNumbers(sectionTables, live), [sectionTables, live]);
  const floor: FloorTable[] = sectionTables.map((table) => {
    const check = table.id === holdId ? undefined : checks.get(table.id);
    if (check === undefined) return { table };
    const landed = landedAt[table.id];
    const ms = landed ? now.getTime() - landed : (table.seatedMinutes ?? 0) * 60_000;
    return { table, check, timer: elapsed(ms) };
  });
  const online = live.filter((o) => isOnline(o) && o.status !== "rejected" && o.status !== "paid" && o.tableId !== holdId);
  const unseen = online.filter((o) => !seen.has(o.id)).length;

  const detail = tables.find((t) => t.id === detailId);
  const detailCheck = detail && checks.get(detail.id);
  const openTable = (tableId: string) => {
    setDetailId(tableId);
    setSeen((prev) => new Set([...prev, ...ordersOf(live, tableId).map((o) => o.id)]));
  };
  const settleWithTabSquare = (tableId: string) => {
    setTendered(true);
    timers.current.push(
      setTimeout(() => {
        const last = Math.max(0, ...ordersOf(orders, tableId).map((o) => o.placedAtTick));
        setClosed((prev) => ({ ...prev, [tableId]: last }));
        setCheckoutId(undefined);
        setDetailId(undefined);
        setTendered(false);
        setSeatingId(tableId);
      }, SETTLED_MS),
      setTimeout(() => setSeatingId(undefined), SETTLED_MS + 1000),
    );
  };

  if (!mounted) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center overflow-hidden"
      role="dialog"
      aria-label="POS"
      onClick={(e) => e.target === e.currentTarget && hide()}
    >
      {/* dimmed stage, blurred harder toward the edges so only the POS stays in focus */}
      <div
        aria-hidden
        className={cn("pointer-events-none absolute inset-0 transition-opacity ease-out", shown ? "opacity-100" : "opacity-0")}
        style={{ transitionDuration: `${FADE_MS}ms` }}
      >
        {PROGRESSIVE_BLUR.map((l) => {
          const mask = `radial-gradient(ellipse at center, transparent ${100 - l.stop}%, black ${100 - l.stop * 0.5}%)`;
          return (
            <div
              key={l.blur}
              className="absolute inset-0"
              style={{
                backdropFilter: `blur(${l.blur * 1.5}px)`,
                WebkitBackdropFilter: `blur(${l.blur * 1.5}px)`,
                maskImage: mask,
                WebkitMaskImage: mask,
              }}
            />
          );
        })}
        <div className="absolute inset-0 bg-black/45" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(0,0,0,0.45)_100%)]" />
      </div>

      {/* iPad, landscape */}
      <div
        className="pointer-events-auto relative shrink-0 transition-[opacity,transform] ease-[cubic-bezier(0.2,0.8,0.2,1)]"
        style={{
          width: OUTER.w,
          height: OUTER.h,
          transitionDuration: `${FADE_MS}ms`,
          opacity: shown ? 1 : 0,
          transform: `translateY(${shown ? 0 : 24}px) scale(${scale * (shown ? 1 : 0.96)})`,
        }}
      >
        <div className="absolute inset-0 rounded-[44px] bg-[#0b0b0d] shadow-[0_0_0_1.5px_#3a3a3e,0_0_0_3.5px_#a7a8ac,0_0_0_4.5px_#56575b,0_50px_120px_-20px_rgba(0,0,0,0.9)]" />
        {/* front camera on the long edge */}
        <div className="absolute top-[9px] left-1/2 size-2 -translate-x-1/2 rounded-full bg-[#1b1c20] shadow-[inset_0_0_0_1.5px_#2a2b31]" />
        <div
          className={cn(inter.className, "absolute overflow-hidden rounded-[18px] bg-[#1e1f22] select-none")}
          style={{ left: BEZEL, top: BEZEL, width: SCREEN.w, height: SCREEN.h }}
        >
          {detail && detailCheck !== undefined && checkoutId === detail.id ? (
            <PosCheckout
              orders={ordersOf(live, detail.id)}
              check={detailCheck}
              now={now}
              paid={tendered}
              onBack={() => setCheckoutId(undefined)}
              onTabSquare={() => settleWithTabSquare(detail.id)}
            />
          ) : detail && detailCheck !== undefined ? (
            <PosDetail
              table={detail}
              check={detailCheck}
              orders={ordersOf(live, detail.id)}
              menu={menu}
              now={now}
              onBack={() => setDetailId(undefined)}
              onCheckout={() => setCheckoutId(detail.id)}
            />
          ) : (
            <PosFloor
              tables={floor}
              online={online.length}
              unseen={unseen}
              banner={banner}
              seating={seatingId}
              onDismissBanner={() => setBanner(false)}
              onOpenTable={openTable}
            />
          )}
        </div>
      </div>
    </div>
  );
}
