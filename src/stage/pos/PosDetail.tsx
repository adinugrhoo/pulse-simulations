import Image from "next/image";
import { useState } from "react";
import type { Order, Table } from "@/engine/types";
import { cn } from "@/lib/cn";
import type { ResolvedMenu } from "@/menu/types";
import { POS_STAFF, checkLabel, money, ticketOf } from "./data";

const ASSET = "/figma/pos";

/**
 * Pulse Figma 1173:1129: the POS check for a table Pulse seated, 1024 x 768. The ticket is the
 * table's Pulse orders (every line, service charge and GST as Pulse bills them); the grid on the
 * right is the merchant's POS menu.
 */
export function PosDetail({
  table,
  check,
  orders,
  menu,
  now,
  onBack,
  onCheckout,
}: {
  table: Table;
  check: number;
  orders: Order[];
  menu: ResolvedMenu;
  now: Date;
  onBack: () => void;
  /** The amount at the bottom opens the checkout. */
  onCheckout: () => void;
}) {
  const ticket = ticketOf(orders);
  const categories = menu.tablet.slice(0, 5);
  const [categoryId, setCategoryId] = useState(categories[0]?.id);
  const products = (categories.find((c) => c.id === categoryId) ?? categories[0])?.dishes ?? [];

  const time = `${String(now.getHours()).padStart(2, "0")}.${String(now.getMinutes()).padStart(2, "0")}`;
  const date = now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");

  return (
    <div className="flex size-full flex-col bg-[#ebf3fc]">
      {/* top-nav-bar */}
      <div className="relative flex h-[60px] w-full shrink-0 items-center justify-between border border-[#d0dfec] bg-[#ebf3fc] px-4">
        <div className="flex items-center gap-4">
          <button type="button" onClick={onBack} aria-label="Back to tables" className="size-5">
            <Image src={`${ASSET}/detail-chevron-left.svg`} alt="" width={20} height={20} className="size-5" />
          </button>
          <div className="flex flex-col items-start gap-0.5 whitespace-nowrap">
            <p className="text-[14px] font-bold text-[#1e4d6e]">{time}</p>
            <p className="text-[11px] font-medium text-[#5d85a6]">{date}</p>
          </div>
        </div>
        <div className="absolute left-1/2 flex -translate-x-1/2 flex-col items-center gap-0.5 whitespace-nowrap">
          <p className="text-[18px] font-bold text-[#227eb8]">{219500 + check}</p>
          <p className="text-[12px] font-semibold text-[#5d85a6]">Eat In</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1">
            <Image src={`${ASSET}/detail-file-text.svg`} alt="" width={18} height={18} className="size-[18px]" />
            <div className="rounded-full bg-[#3c96d2] px-[5px] py-0.5">
              <p className="text-[11px] font-bold whitespace-nowrap text-white">{orders.length}</p>
            </div>
          </div>
          <Image src={`${ASSET}/expand.svg`} alt="" width={18} height={18} className="size-[18px]" />
          <Image src={`${ASSET}/search.svg`} alt="" width={18} height={18} className="size-[18px]" />
          <Image src={`${ASSET}/printer.svg`} alt="" width={18} height={18} className="size-[18px]" />
          <p className="text-[13px] font-semibold whitespace-nowrap text-[#1e4d6e]">{POS_STAFF}</p>
          <Image src={`${ASSET}/detail-log-out.svg`} alt="" width={18} height={18} className="size-[18px]" />
          <div className="flex items-center gap-1">
            <p className="text-[12px] font-semibold whitespace-nowrap text-[#1e4d6e]">37%</p>
            <Image src={`${ASSET}/wifi.svg`} alt="" width={20} height={20} className="size-5" />
            <Image src={`${ASSET}/battery.svg`} alt="" width={28} height={20} className="h-5 w-7" />
          </div>
        </div>
      </div>

      <div className="flex min-h-0 w-full flex-1 items-start">
        {/* left-ticket-panel */}
        <div className="flex h-full w-[440px] shrink-0 flex-col border border-[#d0dfec] bg-[#f4f8fd]">
          <div className="flex w-full shrink-0 items-center justify-between border border-[#d0dfec] p-4">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-full border border-[#3c96d2] bg-white">
                <Image src={`${ASSET}/user.svg`} alt="" width={18} height={18} className="size-[18px]" />
              </div>
              <div className="flex flex-col items-start gap-0.5 whitespace-nowrap">
                <p className="w-[260px] truncate text-[14px] font-bold text-[#1e4d6e]">
                  {table.guestName && table.guestName !== "Guest" ? table.guestName : "Guest Customer"}, {checkLabel(check)}
                </p>
                <p className="text-[12px] font-medium text-[#5d85a6]">
                  {table.label} - {POS_STAFF}
                </p>
              </div>
            </div>
            <Image src={`${ASSET}/more-horizontal.svg`} alt="" width={20} height={20} className="size-5" />
          </div>

          <div className="flex min-h-0 w-full flex-1 flex-col gap-px overflow-y-auto">
            {ticket.lines.map((l, i) => (
              <div key={`${l.lineId}-${i}`} className={cn("flex w-full items-center px-3 py-2.5", i % 2 ? "bg-[#ebf3fc]" : "bg-[#dee9f5]")}>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="text-[11px] font-semibold text-[#5d85a6]">Seat 0</p>
                  <p className="text-[13px] font-bold text-[#1e4d6e]">{l.name}</p>
                  {(l.modifiers?.length || l.notes) && (
                    <p className="truncate text-[11px] font-medium text-[#5d85a6]">
                      {[...(l.modifiers ?? []), ...(l.notes ? [l.notes] : [])].join(", ")}
                    </p>
                  )}
                </div>
                <p className="w-[30px] shrink-0 text-center text-[13px] font-semibold text-[#1e4d6e]">{l.qty}</p>
                <p className="w-[70px] shrink-0 text-right text-[13px] font-semibold text-[#1e4d6e]">{money(l.unitPrice)}</p>
                <p className="w-[75px] shrink-0 text-right text-[13px] font-bold text-[#1e4d6e]">{money(l.unitPrice * l.qty)}</p>
              </div>
            ))}
            <div className="flex w-full shrink-0 items-start bg-white p-3 text-[13px]">
              <p className="min-w-0 flex-1 font-medium text-[#5d85a6] italic">Service Charge</p>
              <p className="w-[75px] shrink-0 text-right font-semibold text-[#1e4d6e]">{money(ticket.service)}</p>
            </div>
          </div>

          {/* billing-summary */}
          <div className="flex w-full shrink-0 items-start border border-[#d0dfec] bg-[#f4f8fd] p-4">
            <div className="h-[100px] min-w-0 flex-1" />
            <div className="flex w-[240px] shrink-0 flex-col gap-1">
              <SummaryRow label="Discounts:" value={money(0)} />
              <SummaryRow label="Sub Total:" value={money(ticket.subTotal)} />
              <SummaryRow label="Surcharge:" value={money(0)} />
              <SummaryRow label="Tax:" value={money(ticket.tax)} />
              <div className="h-2 w-full bg-[#d0dfec]" />
              <div className="flex w-full items-center justify-between font-bold whitespace-nowrap">
                <p className="text-[15px] text-[#5d85a6]">Total:</p>
                <p className="text-[16px] text-[#1e4d6e]">{money(ticket.total)}</p>
              </div>
              <SummaryRow label="Items:" value={String(ticket.count)} />
            </div>
          </div>

          {/* ticket-footer-actions */}
          <div className="flex w-full shrink-0 items-start gap-2.5 border border-[#d0dfec] bg-white p-3">
            {["Cancel", "Hold", "Send"].map((label) => (
              <button
                key={label}
                type="button"
                onClick={onBack}
                className="flex h-12 min-w-0 flex-1 items-center justify-center rounded-lg border border-[#3c96d2] bg-white text-[15px] font-semibold text-[#3c96d2]"
              >
                {label}
              </button>
            ))}
          </div>

          {/* bottom-system-tabs */}
          <div className="flex h-14 w-full shrink-0 items-center justify-between border border-[#d0dfec] bg-white px-4">
            {["layout", "users", "printer-tab", "coffee"].map((icon) => (
              <Image key={icon} src={`${ASSET}/${icon}.svg`} alt="" width={24} height={24} className="size-6" />
            ))}
            <button
              type="button"
              onClick={onCheckout}
              className="flex items-center rounded-lg border border-[#3c96d2] bg-[#ebf3fc] px-4 py-2 transition-colors hover:bg-[#dbeaf8] active:scale-[0.98]"
            >
              <p className="text-[16px] font-bold whitespace-nowrap text-[#227eb8]">{money(ticket.total)}</p>
            </button>
          </div>
        </div>

        {/* right-grid-panel */}
        <div className="flex h-full min-w-0 flex-1 flex-col gap-4 overflow-hidden p-5">
          <div className="flex w-full flex-col gap-2">
            <p className="text-[13px] font-bold text-[#1e4d6e] uppercase">Category</p>
            <div className="flex w-full items-start gap-2.5">
              {categories.map((c) => {
                const on = c.id === categoryId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategoryId(c.id)}
                    className={cn(
                      "flex min-w-0 flex-1 items-center justify-center rounded-lg p-3",
                      on ? "border-2 border-[#3c96d2] bg-white p-2.5" : "bg-[#3c96d2]",
                    )}
                  >
                    <p className={cn("w-full truncate text-center text-[14px] font-semibold", on ? "text-[#227eb8]" : "text-white")}>
                      {c.name}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex min-h-0 w-full flex-col gap-2">
            <p className="text-[13px] font-bold text-[#1e4d6e] uppercase">Products</p>
            <div className="flex w-full flex-wrap content-start items-start gap-2.5 overflow-y-auto">
              {products.map((d) => (
                <div key={d.id} className="flex size-[100px] shrink-0 items-center justify-center rounded-lg bg-[#3c96d2] p-2">
                  <p className="line-clamp-4 w-full text-center text-[13px] leading-[1.2] font-medium text-white">{d.name}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* bottom-warning-banner */}
      <div className="flex h-8 w-full shrink-0 items-center justify-center bg-[#dc3545] px-4">
        <p className="flex-1 text-center text-[12px] font-semibold text-white">
          Printer and card swipe will not work unless you connect to the correct Revel Wireless Network.
        </p>
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex w-full items-center justify-between text-[13px] whitespace-nowrap">
      <p className="font-medium text-[#5d85a6]">{label}</p>
      <p className="font-semibold text-[#1e4d6e]">{value}</p>
    </div>
  );
}
