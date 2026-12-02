"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { modifierGroupsFor } from "@/config/global/modifiers";
import { cn } from "@/lib/cn";
import { cartTotal } from "@/engine/reducer";
import { useSim } from "@/engine/store";
import { useMenu } from "@/menu/hooks";
import type { Dish } from "@/menu/types";
import { VENUE, Wordmark } from "./brand";
import { AddSeal, C, Icon, LINE, SERIF, Shot, VibeScreen, fmt } from "./ui";

/** Plain (no-modifier) cart lines of a dish: the ones the menu's stepper can count up and down. */
const plainLines = <L extends { itemId: string; modifiers?: string[]; notes?: string }>(cart: L[], id: string) =>
  cart.filter((l) => l.itemId === id && !l.modifiers?.length && !l.notes);

/**
 * lokkee's card: the room as a hero with the wordmark, a sticky rail of
 * categories, the first category as big swipeable cards, every other one as
 * photo rows. Pulse's mobile categories and dishes; tapping a plate opens its
 * detail, "+" adds it (or opens the detail when it has choices to make).
 */
export function VibeMenuScreen() {
  const dispatch = useSim((s) => s.dispatch);
  const tableLabel = useSim((s) => s.tables.find((t) => t.id === s.customer.tableId)?.label ?? "Table");
  const tableId = useSim((s) => s.customer.tableId);
  const hasOrders = useSim((s) => s.orders.some((o) => o.tableId === tableId && o.status !== "rejected" && o.status !== "paid"));
  const cart = useSim((s) => s.customer.cart);
  const menu = useMenu();
  const sections = useMemo(() => menu.mobile.filter((c) => c.dishes.length > 0), [menu]);
  const [active, setActive] = useState(sections[0]?.id);
  const refs = useRef<Partial<Record<string, HTMLElement | null>>>({});
  const scroller = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const tabs = useRef<Partial<Record<string, HTMLButtonElement | null>>>({});

  // keep the active category in view on the rail as the card scrolls under it
  useEffect(() => {
    const tab = active ? tabs.current[active] : null;
    const box = rail.current;
    if (tab && box) box.scrollTo({ left: Math.max(0, tab.offsetLeft - 22), behavior: "smooth" });
  }, [active]);

  const cartQty = cart.reduce((n, l) => n + l.qty, 0);
  const amount = cartTotal(cart);

  const open = (d: Dish) => dispatch({ type: "customer/open-item", itemId: d.id });
  const add = (d: Dish) => {
    if (d.soldOut) return;
    if (modifierGroupsFor(d, menu)) return open(d);
    const line = plainLines(cart, d.id)[0];
    if (line) dispatch({ type: "customer/increment-cart-line", lineId: line.lineId });
    else dispatch({ type: "customer/add-to-cart", line: { itemId: d.id, name: d.name, unitPrice: d.price, qty: 1 } });
  };
  const less = (d: Dish) => {
    const line = plainLines(cart, d.id)[0];
    if (line) dispatch({ type: "customer/decrement-cart-line", lineId: line.lineId });
  };
  const qtyOf = (d: Dish) => plainLines(cart, d.id).reduce((n, l) => n + l.qty, 0);

  const jump = (id: string) => {
    setActive(id);
    const el = refs.current[id];
    const box = scroller.current;
    if (el && box) box.scrollTo({ top: el.offsetTop - 58, behavior: "smooth" });
  };

  const onScroll = () => {
    const box = scroller.current;
    if (!box) return;
    let current = sections[0]?.id;
    for (const s of sections) {
      const el = refs.current[s.id];
      if (el && el.offsetTop - 70 <= box.scrollTop) current = s.id;
    }
    if (current !== active) setActive(current);
  };

  const [lead, ...rest] = sections;

  return (
    <VibeScreen>
      <div ref={scroller} onScroll={onScroll} className="relative flex-1 overflow-y-auto [scrollbar-width:none]">
        {/* hero: the room, with the wordmark on it */}
        <div className="relative h-[290px] w-full overflow-hidden">
          <Image src={VENUE.room} alt="" fill unoptimized className="object-cover" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.42)_0%,rgba(0,0,0,0)_38%,rgba(0,0,0,0)_75%,rgba(0,0,0,.18)_100%)]" />
          <div className="absolute inset-x-0 top-0 flex items-center justify-between px-[18px] pt-3 text-white">
            <button aria-label="Menu" className="flex size-9 items-center justify-center">
              <Icon.Burger className="size-6" />
            </button>
            <div className="flex items-center gap-4">
              <span className="text-[10px] font-medium tracking-[0.16em] uppercase">{tableLabel}</span>
              <button aria-label="Search" className="flex size-9 items-center justify-center">
                <Icon.Search className="size-[22px]" />
              </button>
            </div>
          </div>
          <Wordmark className="absolute top-[78px] left-1/2 h-[130px] w-[310px] -translate-x-1/2" />
        </div>

        {/* category rail, sticky under the device's top edge */}
        <div className="sticky top-0 z-20 border-b" style={{ background: C.bg, borderColor: LINE }}>
          <div className="flex items-center">
            <div ref={rail} className="flex min-w-0 flex-1 gap-5 overflow-x-auto pl-[22px] [scrollbar-width:none]">
              {menu.mobile.map((c) => {
                const on = c.id === active;
                const empty = c.dishes.length === 0;
                return (
                  <button
                    key={c.id}
                    ref={(el) => {
                      tabs.current[c.id] = el;
                    }}
                    disabled={empty}
                    onClick={() => jump(c.id)}
                    className="relative flex shrink-0 items-center gap-2.5 py-3 disabled:opacity-40"
                  >
                    <Shot src={c.image} alt="" sizes="32px" className="size-8" rounded="rounded-[8px]" />
                    <span className={cn(SERIF, "text-[17px] whitespace-nowrap")} style={{ color: on ? C.fg : C.fg3 }}>
                      {c.label ?? c.name}
                    </span>
                    {on ? <span className="absolute inset-x-0 bottom-0 h-[2px] bg-(--mobile-primary)" /> : null}
                  </button>
                );
              })}
              <span className="w-4 shrink-0" />
            </div>
            <div className="flex shrink-0 items-center gap-1 pr-3 pl-2" style={{ boxShadow: `-14px 0 14px -4px ${C.bg}` }}>
              <button aria-label="All categories" className="flex size-9 items-center justify-center">
                <Icon.Down className="size-5" />
              </button>
              <button aria-label="Filter" className="flex size-9 items-center justify-center">
                <Icon.Filter className="size-[22px]" />
              </button>
            </div>
          </div>
        </div>

        {/* lead category as big cards */}
        {lead ? (
          <section
            ref={(el) => {
              refs.current[lead.id] = el;
            }}
            className="pt-7"
          >
            <div className="flex items-center gap-2 px-[22px]">
              <h2 className={cn(SERIF, "text-[23px] leading-[1.06] tracking-[0.01em]")}>{lead.name}</h2>
              <Icon.Sparkle className="size-[18px] text-(--mobile-primary)" />
            </div>
            <div className="mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-[18px] pb-2 [scrollbar-width:none]">
              {lead.dishes.map((d) => (
                <div
                  key={d.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => open(d)}
                  className="relative h-[396px] w-[318px] shrink-0 snap-center overflow-hidden rounded-[26px] shadow-[0_24px_60px_-34px_rgba(43,32,20,.7)]"
                >
                  <Shot src={d.image} alt={d.name} sizes="318px" className={cn("absolute inset-0", d.soldOut && "grayscale")} rounded="rounded-[26px]" />
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0)_45%,rgba(20,14,8,.72)_100%)]" />
                  <div className="absolute inset-x-5 bottom-5 flex flex-col items-start gap-2.5 text-white">
                    <p className={cn(SERIF, "text-[27px] leading-[1.05] [text-shadow:0_2px_12px_rgba(0,0,0,.35)]")}>{d.name}</p>
                    {d.soldOut ? (
                      <span className="rounded-[6px] bg-white/90 px-2 py-0.5 text-[12.5px] font-semibold" style={{ color: C.fg }}>
                        Sold out
                      </span>
                    ) : d.tags?.[0] ? (
                      <span className="flex items-center gap-1.5 rounded-[6px] bg-[#E3C77A] px-2 py-0.5 text-[12.5px] font-semibold" style={{ color: C.fg }}>
                        <Icon.ThumbUp className="size-3.5" />
                        {d.tags[0]}
                      </span>
                    ) : null}
                    <div className="flex w-full items-center justify-between">
                      <span className="text-[16px] font-light">{fmt(d.price)}</span>
                      {d.soldOut ? null : <AddSeal onClick={() => add(d)} label={`Add ${d.name}`} className="size-10" />}
                    </div>
                  </div>
                  {qtyOf(d) > 0 ? (
                    <span className="absolute top-4 right-4 flex h-7 min-w-7 items-center justify-center rounded-full bg-(--mobile-primary) px-2 text-[13px] font-medium text-white">
                      {qtyOf(d)}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* every other category as rows; its first plate gets the full-width shot */}
        {rest.map((s) => (
          <section
            key={s.id}
            ref={(el) => {
              refs.current[s.id] = el;
            }}
            className="pt-9"
          >
            <h2 className={cn(SERIF, "px-[22px] text-[23px] leading-[1.06] tracking-[0.01em]")}>{s.name}</h2>
            <p className="mt-2 px-[22px] text-[14px] leading-[1.6]" style={{ color: C.fg3 }}>
              {s.dishes.length} {s.dishes.length === 1 ? "plate" : "plates"} in this part of the card.
            </p>
            {s.dishes.map((d, i) =>
              i === 0 ? (
                <FeatureRow key={d.id} dish={d} qty={qtyOf(d)} onOpen={() => open(d)} onAdd={() => add(d)} onLess={() => less(d)} />
              ) : (
                <DishRow key={d.id} dish={d} qty={qtyOf(d)} onOpen={() => open(d)} onAdd={() => add(d)} onLess={() => less(d)} />
              ),
            )}
          </section>
        ))}

        <div className={cn("shrink-0", cartQty > 0 ? "h-28" : "h-20")} />
      </div>

      {/* checkout bar, or the way to the bill once something has been sent */}
      {cartQty > 0 ? (
        <div className="absolute inset-x-0 bottom-0 z-30 flex items-end gap-2 px-3 pb-3">
          {hasOrders ? (
            <button
              aria-label="Your bill"
              onClick={() => dispatch({ type: "customer/request-bill" })}
              className="flex size-[58px] shrink-0 items-center justify-center rounded-[18px] border border-white/80 backdrop-blur-xl"
              style={{ background: "rgba(247,243,235,.86)" }}
            >
              <Icon.Receipt className="size-6" />
            </button>
          ) : null}
          <button
            onClick={() => dispatch({ type: "customer/open-cart" })}
            className="flex h-[58px] min-w-0 flex-1 items-center justify-between rounded-[18px] bg-(--mobile-primary) px-5 text-white shadow-[0_18px_40px_-18px_rgba(43,32,20,.8)] transition active:scale-[0.99]"
          >
            <span className="flex items-center gap-3">
              <span className="relative">
                <Icon.Bag className="size-6" />
                <span className="absolute -top-1.5 -right-2 flex size-[18px] items-center justify-center rounded-full text-[10.5px] font-semibold" style={{ background: C.flag }}>
                  {cartQty}
                </span>
              </span>
              <span className="text-[17px] font-medium">{fmt(amount)}</span>
            </span>
            <span className="flex items-center gap-1 text-[16px] font-medium">
              Checkout
              <Icon.Right className="size-4" />
            </span>
          </button>
        </div>
      ) : hasOrders ? (
        <div className="absolute right-3 bottom-3 z-30">
          <button
            onClick={() => dispatch({ type: "customer/request-bill" })}
            className="flex h-[50px] items-center gap-2 rounded-full bg-(--mobile-primary) px-5 text-[15px] font-medium text-white shadow-[0_18px_40px_-18px_rgba(43,32,20,.8)]"
          >
            <Icon.Receipt className="size-5" />
            Your bill
          </button>
        </div>
      ) : null}
    </VibeScreen>
  );
}

type RowProps = { dish: Dish; qty: number; onOpen: () => void; onAdd: () => void; onLess: () => void };

/** Minus / count / plus once a plate is on the round; the seal before that. */
function RowAction({ dish, qty, onAdd, onLess }: Omit<RowProps, "onOpen">) {
  if (dish.soldOut) {
    return (
      <span className="rounded-[6px] px-2 py-1 text-[12px] font-medium" style={{ background: C.surface2, color: C.fg3 }}>
        Sold out
      </span>
    );
  }
  if (qty === 0) return <AddSeal onClick={onAdd} label={`Add ${dish.name}`} />;
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="flex h-8 items-center gap-1 rounded-full border border-(--mobile-primary) px-1 text-(--mobile-primary)"
    >
      <button aria-label={`Remove one ${dish.name}`} onClick={onLess} className="flex size-6 items-center justify-center">
        <Icon.Minus className="size-4" />
      </button>
      <span className="w-5 text-center text-[14px] font-medium tabular-nums">{qty}</span>
      <button aria-label={`Add one ${dish.name}`} onClick={onAdd} className="flex size-6 items-center justify-center">
        <Icon.Plus className="size-4" />
      </button>
    </div>
  );
}

function Meta({ dish }: { dish: Dish }) {
  return (
    <>
      {dish.description ? (
        <span className="line-clamp-3 text-[14px] leading-[1.5]" style={{ color: C.fg3 }}>
          {dish.description}
        </span>
      ) : null}
      {dish.kcal || dish.tags?.length ? (
        <span className="flex flex-wrap items-center gap-x-1.5 text-[12px] font-normal" style={{ color: C.fg3 }}>
          {dish.tags?.[0] ? <span style={{ color: C.flag }}>{dish.tags[0]}</span> : null}
          {dish.tags?.[0] && dish.kcal ? <span>·</span> : null}
          {dish.kcal ? <span>{dish.kcal} kCal</span> : null}
        </span>
      ) : null}
    </>
  );
}

function DishRow({ dish, qty, onOpen, onAdd, onLess }: RowProps) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      className="flex gap-4 border-b px-[22px] py-4 text-left"
      style={{ borderColor: LINE }}
    >
      <Shot src={dish.image} alt={dish.name} sizes="140px" className={cn("h-[160px] w-[140px] shrink-0", dish.soldOut && "grayscale")} />
      <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
        <span className={cn(SERIF, "text-[16px] leading-[1.18] tracking-[0.03em]")}>{dish.name}</span>
        <Meta dish={dish} />
        <div className="mt-auto flex items-center justify-between">
          <span className="text-[15px]">{fmt(dish.price)}</span>
          <RowAction dish={dish} qty={qty} onAdd={onAdd} onLess={onLess} />
        </div>
      </div>
    </div>
  );
}

function FeatureRow({ dish, qty, onOpen, onAdd, onLess }: RowProps) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      className="flex flex-col gap-3 border-b px-[22px] pt-5 pb-5 text-left"
      style={{ borderColor: LINE }}
    >
      <Shot src={dish.image} alt={dish.name} sizes="331px" className={cn("aspect-square w-full", dish.soldOut && "grayscale")} />
      <span className={cn(SERIF, "pt-1 text-[19px] leading-[1.15] tracking-[0.02em]")}>{dish.name}</span>
      <Meta dish={dish} />
      <div className="flex items-center justify-between">
        <span className="text-[15px]">{fmt(dish.price)}</span>
        <RowAction dish={dish} qty={qty} onAdd={onAdd} onLess={onLess} />
      </div>
    </div>
  );
}
