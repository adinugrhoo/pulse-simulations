"use client";

import { useMemo, useState } from "react";
import { modifierGroupsFor } from "@/config/global/modifiers";
import { useSim } from "@/engine/store";
import type { OrderStatus } from "@/engine/types";
import { cn } from "@/lib/cn";
import { useMenu } from "@/menu/hooks";
import type { Dish } from "@/menu/types";
import { AddSeal, C, Eyebrow, GlassDock, Icon, LINE, OutlineButton, PrimaryButton, SERIF, Shot, VibeScreen, fmt, tint } from "./ui";

/**
 * lokkee's "Sent to the kitchen." page: the check, table and order pills, the
 * order folded under "View order details", a card for while the kitchen cooks
 * (here: Pulse's "pay at your table later" message), plates for the next round,
 * and Your bill / Another round.
 */
const HEADLINE: Partial<Record<OrderStatus, string>> = {
  accepted: "The kitchen has it.",
  preparing: "On the stove now.",
  served: "Served. Enjoy.",
  rejected: "The kitchen sent it back.",
};

/** The same page once the waiter moves the order on: the headline follows its status. */
export function VibeOrderStatusScreen() {
  return <VibeOrderPlacedScreen tracking />;
}

export function VibeOrderPlacedScreen({ tracking }: { tracking?: boolean } = {}) {
  const dispatch = useSim((s) => s.dispatch);
  const tableId = useSim((s) => s.customer.tableId);
  const tableLabel = useSim((s) => s.tables.find((t) => t.id === s.customer.tableId)?.label ?? "Table");
  const orders = useSim((s) => s.orders);
  const menu = useMenu();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const order = useMemo(
    () =>
      tracking
        ? orders.find((o) => o.tableId === tableId && o.status !== "paid")
        : orders.find((o) => o.tableId === tableId && o.status !== "rejected" && o.status !== "paid"),
    [orders, tableId, tracking],
  );
  const headline = (tracking && order && HEADLINE[order.status]) || "Sent to the kitchen.";
  const sent = useMemo(() => new Set(order?.lines.map((l) => l.itemId)), [order]);
  const next = useMemo(() => menu.mobileDishes.filter((d) => !sent.has(d.id) && !d.soldOut).slice(0, 5), [menu, sent]);

  const viewBill = () => dispatch({ type: "customer/request-bill" });
  const anotherRound = () => dispatch({ type: "sim/navigate", mobile: "menu" });
  const add = (d: Dish) =>
    modifierGroupsFor(d, menu)
      ? dispatch({ type: "customer/open-item", itemId: d.id })
      : dispatch({ type: "customer/add-to-cart", line: { itemId: d.id, name: d.name, unitPrice: d.price, qty: 1 } });

  return (
    <VibeScreen>
      <div className="flex-1 overflow-y-auto pb-32 [scrollbar-width:none]">
        <div className="flex flex-col items-center px-6 pt-9 text-center" style={{ background: "linear-gradient(180deg,#E7E4DA 0%,#F1ECE3 100%)" }}>
          <div className="flex size-[46px] items-center justify-center rounded-full border-[1.5px] border-(--mobile-primary) text-(--mobile-primary)">
            <Icon.Check className="size-6" />
          </div>
          <h1 className={cn(SERIF, "mt-5 text-[32px] leading-none tracking-[-0.01em]")}>{headline}</h1>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Pill>{tableLabel}</Pill>
            <Pill>
              <button
                onClick={() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1400);
                }}
                className="flex items-center gap-2"
              >
                {copied ? "Copied" : `Order #${order?.id ?? "—"}`}
                <Icon.Copy className="size-4" />
              </button>
            </Pill>
          </div>
          <button onClick={() => setOpen((o) => !o)} className="mt-5 flex items-center gap-1.5 text-[15px] font-medium text-(--mobile-primary)">
            {open ? "Hide order details" : "View order details"}
            <Icon.Down className={cn("size-4 transition", open && "rotate-180")} />
          </button>
          {open && order ? (
            <div className="mt-4 w-full rounded-[14px] border px-4 py-2 text-left" style={{ borderColor: LINE, background: C.surface }}>
              {order.lines.map((l) => (
                <div key={l.lineId} className="flex items-baseline gap-3 border-b py-2.5 last:border-0" style={{ borderColor: LINE }}>
                  <span className={cn(SERIF, "min-w-0 flex-1 text-[15px]")}>{l.name}</span>
                  <span className="text-[13px]" style={{ color: C.fg3 }}>
                    ×{l.qty}
                  </span>
                  <span className="w-[76px] text-right text-[14px]">{fmt(l.unitPrice * l.qty)}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {/* while the kitchen cooks */}
        <div className="mx-[18px] mt-8 overflow-hidden rounded-[22px] border" style={{ borderColor: tint(22), background: "linear-gradient(120deg,#EEEBE2 0%,#E9E5DB 100%)" }}>
          <div className="relative flex min-h-[180px] items-stretch">
            <div className="relative z-10 flex flex-1 flex-col justify-between py-5 pl-[18px]">
              <div>
                <Eyebrow className="text-(--mobile-primary)">While the kitchen cooks</Eyebrow>
                <p className={cn(SERIF, "mt-2 text-[24px] leading-[1.08]")}>
                  No need to
                  <br />
                  leave your seat
                </p>
              </div>
              <button
                onClick={viewBill}
                className="mt-4 flex w-fit items-center gap-2 rounded-full bg-(--mobile-primary) px-4 py-2.5 text-[15px] font-medium text-white shadow-[0_12px_24px_-12px_rgba(43,32,20,.8)]"
              >
                Pay at your table
                <Icon.Arrow className="size-4" />
              </button>
            </div>
            {/* the empty plate */}
            <div className="absolute top-1/2 -right-4 size-[140px] -translate-y-1/2 rounded-full border-[7px] border-(--mobile-primary) bg-[#F7F4EE] shadow-[0_14px_30px_-14px_rgba(43,32,20,.6)]">
              <div className="absolute inset-[14px] rounded-full border shadow-[inset_0_2px_10px_rgba(0,0,0,.06)]" style={{ borderColor: "rgba(34,27,20,.1)" }} />
            </div>
          </div>
        </div>

        {/* next round */}
        {next.length ? (
          <div className="pt-9">
            <p className={cn(SERIF, "px-[18px] text-[25px] leading-none")}>For your next round</p>
            <p className="mt-2 px-[18px] text-[14.5px]" style={{ color: C.fg3 }}>
              Goes well with what you just sent
            </p>
            <div className="mt-5 flex gap-3 overflow-x-auto px-[18px] [scrollbar-width:none]">
              {next.map((d) => (
                <div key={d.id} className="flex w-[205px] shrink-0 flex-col">
                  <Shot src={d.image} alt={d.name} sizes="205px" className="size-[205px]">
                    <AddSeal onClick={() => add(d)} label={`Add ${d.name}`} className="absolute right-2.5 bottom-2.5 size-9" />
                  </Shot>
                  <p className={cn(SERIF, "mt-2.5 line-clamp-2 text-[16px] leading-[1.15]")}>{d.name}</p>
                  <p className="mt-1 text-[14px]">{fmt(d.price)}</p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <GlassDock className="flex gap-2.5">
        <OutlineButton onClick={viewBill} className="w-[132px] shrink-0 px-2 whitespace-nowrap">
          Your bill
        </OutlineButton>
        <PrimaryButton onClick={anotherRound} className="flex-1">
          Another round
        </PrimaryButton>
      </GlassDock>
    </VibeScreen>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="flex h-[38px] items-center rounded-full border border-white/90 px-4 text-[14.5px] font-medium shadow-[0_8px_18px_-12px_rgba(43,32,20,.55)]"
      style={{ background: "#F4F0E7" }}
    >
      {children}
    </span>
  );
}
