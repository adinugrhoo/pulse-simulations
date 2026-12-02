import Image from "next/image";
import type { Order } from "@/engine/types";
import { cn } from "@/lib/cn";
import { money, ticketOf } from "./data";

const ASSET = "/figma/pos";

const KEYS = [
  ["7", "8", "9", "$10"],
  ["4", "5", "6", "$20"],
  ["1", "2", "3", "$50"],
  ["C", "0", ".", "del"],
];
const METHODS = [
  ["Cash", "Credit", "Check"],
  ["Gift Card", "TabSquare", "Credit +"],
];
const UTILITIES = [
  { icon: "gift", label: "Gift Receipt" },
  { icon: "mail", label: "Email" },
  { icon: "checkout-printer", label: "Reprint" },
  { icon: "refresh-cw", label: "Refund Payments" },
  { icon: "award", label: "Redeem Points" },
];

/**
 * Pulse Figma 1176:1128: the POS checkout for a table's check, 1024 x 768. The guest already paid
 * through Pulse, so the staff settles the check with the TabSquare tender: Balance Due drops to
 * $0.00 and the table clears on the floor.
 */
export function PosCheckout({
  orders,
  check,
  now,
  paid,
  onBack,
  onTabSquare,
}: {
  orders: Order[];
  check: number;
  now: Date;
  /** Settled with the TabSquare tender. */
  paid: boolean;
  onBack: () => void;
  onTabSquare: () => void;
}) {
  const t = ticketOf(orders);
  const due = paid ? 0 : t.total;
  const stamp = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} ${now
    .toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })
    .replace(",", "")}`;

  return (
    <div className="flex size-full flex-col bg-[#f0f4f7]">
      {/* top-nav-bar */}
      <div className="relative flex h-14 w-full shrink-0 items-center justify-between border-b border-[#d5dfe6] bg-white px-4">
        <div className="flex items-center gap-6">
          <p className="text-[14px] font-semibold whitespace-nowrap text-[#0f304b]">{stamp}</p>
          <button type="button" onClick={onBack} className="flex items-center gap-1">
            <Image src={`${ASSET}/checkout-chevron-left.svg`} alt="" width={16} height={16} className="size-4" />
            <span className="text-[16px] font-medium whitespace-nowrap text-[#009bd9]">Back</span>
          </button>
        </div>
        <p className="absolute left-1/2 -translate-x-1/2 text-center text-[16px] font-semibold whitespace-nowrap text-[#0f304b]">
          Checkout | Order # {219500 + check}
        </p>
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2">
            <Image src={`${ASSET}/signal.svg`} alt="" width={20} height={20} className="size-5" />
            <Image src={`${ASSET}/checkout-wifi.svg`} alt="" width={20} height={20} className="size-5" />
            <p className="text-[13px] font-semibold whitespace-nowrap text-[#0f304b]">37%</p>
            <Image src={`${ASSET}/checkout-battery.svg`} alt="" width={28} height={20} className="h-5 w-7" />
          </div>
          <p className={cn("text-[16px] font-medium whitespace-nowrap", paid ? "text-[#009bd9]" : "text-[#728f9e]")}>Done</p>
        </div>
      </div>

      <div className="flex min-h-0 w-full flex-1 items-start">
        {/* left-column */}
        <div className="flex h-full w-[480px] shrink-0 flex-col justify-between border-r border-[#d5dfe6] bg-[#f2f6f9] px-6 pt-5 pb-6">
          <div className="flex w-full flex-col gap-8">
            <div className="flex w-full flex-col whitespace-nowrap">
              <Row label="Discounts:" value={money(0)} />
              <Row label="Service Fee(s):" value={money(t.service)} />
              <Row label="Sub Total:" value={money(t.subTotal)} />
              <Row label="Surcharge:" value={money(0)} />
              <Row label="Tax:" value={money(t.tax)} />
              <Row label="Autogratuity:" value={money(0)} accent />
              <div className="flex w-full items-center justify-between border-b border-[#d5dfe6] py-3.5 font-bold text-[#0f304b]">
                <p className="text-[14px]">Sub Total:</p>
                <p className="text-[16px]">{money(t.total)}</p>
              </div>
              <div className="flex w-full items-center justify-between border-b border-[#d5dfe6] py-3.5 font-bold">
                <p className="text-[14px] text-[#0f304b]">Balance Due:</p>
                <p
                  key={String(paid)}
                  className={cn(
                    "animate-[pos-fade-in_400ms_ease-out_both] text-[16px]",
                    paid ? "text-[#2e9e5b]" : "text-[#ec6d48]",
                  )}
                >
                  {money(due)}
                </p>
              </div>
            </div>
            <div className="flex w-full items-start justify-center py-4">
              {paid ? (
                <div className="animate-[pos-fade-in_400ms_ease-out_both] flex w-full items-center justify-between rounded-md border border-[#d5dfe6] bg-white px-4 py-3 text-[14px]">
                  <p className="font-semibold text-[#0f304b]">TabSquare</p>
                  <p className="font-semibold text-[#0f304b]">{money(t.total)}</p>
                </div>
              ) : (
                <p className="text-center text-[13px] font-medium whitespace-nowrap text-[#728f9e]">No payments have been made</p>
              )}
            </div>
          </div>
          <div className="flex w-full items-center gap-2 pt-4">
            {UTILITIES.map((u) => (
              <div key={u.label} className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1.5">
                <div className="flex size-9 items-center justify-center">
                  <Image src={`${ASSET}/${u.icon}.svg`} alt="" width={24} height={24} className="size-6" />
                </div>
                <p className="w-full text-center text-[10px] font-semibold text-[#009bd9]">{u.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* right-column */}
        <div className="flex h-full min-w-0 flex-1 flex-col justify-between bg-[#edf1f4] px-8 py-6">
          <div className="flex w-full flex-col gap-5">
            <div className="flex w-full flex-col items-end gap-1 whitespace-nowrap">
              <p className="text-[12px] font-bold tracking-[1px] text-[#0f304b]">PAYMENT AMOUNT</p>
              <p key={String(paid)} className="animate-[pos-fade-in_400ms_ease-out_both] text-[56px] font-light text-[#9cb3c9]">
                {money(due)}
              </p>
            </div>
            <div className="flex w-full flex-col items-end gap-2.5">
              {KEYS.map((row, r) => (
                <div key={r} className="flex items-start gap-2.5">
                  {row.map((k) => {
                    const shortcut = k.startsWith("$") || k === "del";
                    return (
                      <div
                        key={k}
                        className={cn(
                          "flex h-[70px] w-[76px] items-center justify-center rounded-md",
                          shortcut ? "border-[1.5px] border-[#88cde8] bg-[#ebf7fc]" : "border border-[#c8d3dc] bg-[#e1e7ec]",
                        )}
                      >
                        {k === "del" ? (
                          <Image src={`${ASSET}/delete.svg`} alt="" width={24} height={24} className="size-6" />
                        ) : (
                          <p className={cn("text-center", shortcut ? "text-[20px] font-semibold text-[#009bd9]" : "text-[24px] font-medium text-[#0f304b]")}>
                            {k}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <div className="flex w-full flex-col items-end gap-2.5">
            {METHODS.map((row, r) => (
              <div key={r} className="flex items-start gap-2.5">
                {row.map((m) => {
                  const tab = m === "TabSquare";
                  return (
                    <button
                      key={m}
                      type="button"
                      disabled={!tab || paid}
                      onClick={tab ? onTabSquare : undefined}
                      className={cn(
                        "flex h-11 w-[110px] items-center justify-center rounded-md border border-[#c8d3dc] bg-white text-[14px] font-medium text-[#0f304b]",
                        tab && !paid && "cursor-pointer transition-colors hover:border-[#009bd9] hover:bg-[#ebf7fc] active:scale-[0.98]",
                      )}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* footer-warning-strip */}
      <div className="flex h-8 w-full shrink-0 items-center justify-center bg-[#e83a3a]">
        <p className="text-center text-[11px] font-semibold whitespace-nowrap text-white">
          Printer and card swipe will not work unless you connect to the correct Revel Wireless Network.
        </p>
      </div>
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex w-full items-center justify-between border-b border-[#d5dfe6] py-2.5 text-[14px] text-[#728f9e]">
      <p className="font-normal">{label}</p>
      <p className={cn("font-semibold", accent && "text-[#009bd9]")}>{value}</p>
    </div>
  );
}
