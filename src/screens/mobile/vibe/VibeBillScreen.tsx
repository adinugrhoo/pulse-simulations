"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { grandTotal as grandTotalOf, platformFee } from "@/engine/bill";
import { useSim } from "@/engine/store";
import type { SplitPlan } from "@/engine/types";
import { cn } from "@/lib/cn";
import { TIP_CAPTION, showCaption } from "@/stage/demo/captions";
import { usePhaseConfig } from "@/theme/hooks";
import { C, Eyebrow, GlassDock, Icon, LINE, PrimaryButton, Radio, SERIF, Scallop, TitleBar, VibeScreen, fmt, tint } from "./ui";
import { VibeChooseSplitSheet, VibeSplitBillSheet } from "./VibeSplitSheets";

const PAY = "/figma/tablet-payment";

type Method = "apple" | "google" | "paynow" | "grabpay" | "card";

/** A wallet's mark, set like lokkee's: black pill for the phone wallets, a white tile for the rest. */
function Badge({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <span
      className={cn(
        "flex h-[28px] min-w-[44px] items-center justify-center rounded-[6px] border px-1.5 text-[13px] font-medium",
        dark ? "border-black bg-black text-white" : "border-[#221B14]/15 bg-white",
      )}
    >
      {children}
    </span>
  );
}

const METHODS: { id: Method; label: string; chip?: string; marks: React.ReactNode }[] = [
  {
    id: "apple",
    label: "Apple Pay",
    marks: (
      <Badge dark>
        <svg viewBox="0 0 24 24" className="mr-0.5 size-3.5" fill="currentColor" aria-hidden>
          <path d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9s-1.8-.9-3-.8c-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.6 1.3-2.6s-2.5-1-2.5-3.8zM14.2 5.8c.6-.8 1.1-1.9 1-3-1 0-2.1.6-2.8 1.4-.6.7-1.1 1.8-1 2.9 1.1.1 2.1-.5 2.8-1.3z" />
        </svg>
        Pay
      </Badge>
    ),
  },
  {
    id: "google",
    label: "Google Pay",
    marks: (
      <Badge dark>
        <span className="mr-0.5 font-semibold text-[#8ab4f8]">G</span>Pay
      </Badge>
    ),
  },
  {
    id: "paynow",
    label: "PayNow",
    chip: "No card needed",
    marks: (
      <Badge>
        <Image src={`${PAY}/paynow.png`} alt="PayNow" width={40} height={24} className="h-[22px] w-auto object-contain" style={{ width: "auto" }} />
      </Badge>
    ),
  },
  {
    id: "grabpay",
    label: "GrabPay",
    marks: (
      <Badge>
        <Image src={`${PAY}/grabpay.png`} alt="GrabPay" width={40} height={16} className="h-4 w-auto object-contain" style={{ width: "auto" }} />
      </Badge>
    ),
  },
  {
    id: "card",
    label: "Credit/debit card",
    marks: (
      <span className="flex gap-1.5">
        <Badge>
          <Image src={`${PAY}/visa.svg`} alt="Visa" width={30} height={12} className="h-3 w-auto" style={{ width: "auto" }} />
        </Badge>
        <Badge>
          <Image src={`${PAY}/mastercard.svg`} alt="Mastercard" width={24} height={16} className="h-4 w-auto" style={{ width: "auto" }} />
        </Badge>
        <Badge>
          <Image src={`${PAY}/amex.png`} alt="American Express" width={30} height={18} className="h-[18px] w-auto object-contain" style={{ width: "auto" }} />
        </Badge>
      </span>
    ),
  },
];

/**
 * lokkee's "Running bill": the table's receipt folded to one line until opened,
 * the totals, what you pay, Split the bill, the payment methods and Pay. Every
 * amount is Pulse's: 5% service, 9% GST, the phase's split flow and platform fee.
 * The tip is lokkee's running bill v4: Not now, 5/10/15% (10% most tipped, the default),
 * or a custom amount, added on top of what the guest pays.
 */
export function VibeBillScreen() {
  const dispatch = useSim((s) => s.dispatch);
  const tableId = useSim((s) => s.customer.tableId);
  const tableLabel = useSim((s) => s.tables.find((t) => t.id === s.customer.tableId)?.label ?? "Table");
  const table = useSim((s) => s.tables.find((t) => t.id === s.customer.tableId));
  const allOrders = useSim((s) => s.orders);
  const split = useSim((s) => s.customer.split);
  const { splitBill } = usePhaseConfig().features;
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState<Method>("apple");
  const [sheet, setSheet] = useState<"choose" | "split" | null>(null);
  const [mode, setMode] = useState<SplitPlan["mode"]>("equal");
  const [tipPct, setTipPct] = useState(TIP_DEFAULT);
  /** A custom tip, in dollars: overrides the percentage while set. */
  const [tipCustom, setTipCustom] = useState<number | null>(null);

  const orders = useMemo(
    () => allOrders.filter((o) => o.tableId === tableId && o.status !== "rejected" && o.status !== "paid"),
    [allOrders, tableId],
  );
  const lines = orders.flatMap((o) => o.lines);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const itemTotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const service = itemTotal * 0.05;
  const gst = itemTotal * 0.09;
  const grand = grandTotalOf(itemTotal);

  const partial = splitBill && table?.status === "partial";
  const paidSoFar = partial ? (table?.paidBill ?? 0) : 0;
  const balance = partial ? (table?.balance ?? 0) : 0;
  const total = partial ? paidSoFar + balance : grand;
  const base = split ? split.share : partial ? balance : grand;
  const fee = split || partial ? platformFee(base) : 0;
  // like lokkee, a percentage tips on the food in this payment (its share of the items), not on fees
  const tipBase = total > 0 ? itemTotal * (base / total) : 0;
  const tip = tipCustom !== null ? tipCustom : Math.round(tipBase * tipPct) / 100;
  const payable = base + fee + tip;
  const partWay = Boolean(split) && base < grand - 0.005;

  const pay = () => dispatch({ type: partWay ? "customer/pay-share" : "customer/pay-bill", tip: tip || undefined });

  return (
    <VibeScreen>
      <TitleBar title="Running bill" onBack={() => dispatch({ type: "sim/navigate", mobile: "menu" })} />

      <div className="flex-1 overflow-y-auto pb-32 [scrollbar-width:none]">
        {/* the receipt */}
        <div className="px-3.5 pt-5">
          <Scallop />
          <div className="px-5 pt-3 pb-4" style={{ background: C.surface }}>
            <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between py-3 text-[15.5px] font-normal">
              <span>
                {tableLabel} · {count} {count === 1 ? "item" : "items"}
              </span>
              <Icon.Down className={cn("size-5 transition", open && "rotate-180")} />
            </button>
            {open ? (
              <div className="pb-2">
                {lines.length === 0 ? (
                  <p className="py-2 text-[14px]" style={{ color: C.fg3 }}>
                    Nothing on this table&apos;s bill yet.
                  </p>
                ) : (
                  lines.map((l) => (
                    <div key={l.lineId} className="flex items-baseline gap-3 py-1.5">
                      <span className={cn(SERIF, "min-w-0 flex-1 text-[15px]")}>{l.name}</span>
                      <span className="text-[13px]" style={{ color: C.fg3 }}>
                        ×{l.qty}
                      </span>
                      <span className="w-[80px] text-right text-[14.5px]">{fmt(l.unitPrice * l.qty)}</span>
                    </div>
                  ))
                )}
              </div>
            ) : null}
            <div className="border-t border-dashed" style={{ borderColor: "rgba(34,27,20,.3)" }} />

            <div className="flex flex-col gap-3 pt-5 text-[15px]" style={{ color: C.fg2 }}>
              <Row k="Item total" v={fmt(itemTotal)} strong />
              <Row k="Service charge" v={`+${fmt(service)}`} />
              <Row k="GST 9%" v={`+${fmt(gst)}`} />
            </div>
            <div className="my-4 border-t" style={{ borderColor: LINE }} />
            <div className="flex items-center justify-between text-[17px] font-normal">
              <span>{split || partial ? "Grand total" : "Payable amount"}</span>
              <span className="tabular-nums">{fmt(total)}</span>
            </div>

            {split || partial ? (
              <>
                <div className="my-4 border-t border-dashed" style={{ borderColor: "rgba(34,27,20,.3)" }} />
                <div className="flex flex-col gap-3 text-[15px]" style={{ color: C.fg2 }}>
                  {partial ? <Row k="Paid so far" v={fmt(paidSoFar)} /> : null}
                  <Row k={partial ? "Balance" : `${split?.name ?? "Your"}'s share`} v={fmt(base)} />
                  <Row k="Platform fee" v={`+${fmt(fee)}`} />
                </div>
                <div className="mt-4 flex items-center justify-between text-[17px] font-normal">
                  <span>{partial ? "Balance payable" : "Your payable"}</span>
                  <span className="tabular-nums">{fmt(payable)}</span>
                </div>
              </>
            ) : null}
          </div>
          <Scallop flip />
        </div>

        <div className="px-5 pt-7">
          {tip > 0 ? (
            <div className="mb-3 flex items-center justify-between text-[15px]" style={{ color: C.fg2 }}>
              <span>{tipCustom !== null ? "Tip" : `Tip ${tipPct}%`}</span>
              <span className="tabular-nums">+{fmt(tip)}</span>
            </div>
          ) : null}
          <div className="flex items-center justify-between">
            <span className={cn(SERIF, "text-[21px]")}>You pay</span>
            <span className="text-[20px] font-normal tabular-nums">{fmt(payable)}</span>
          </div>

          {/* split */}
          {partial ? null : split ? (
            <div className="mt-5 rounded-[12px] border px-4 py-4" style={{ borderColor: tint(40), background: tint(6) }}>
              <Eyebrow className="text-(--mobile-primary)">{split.mode === "equal" ? "Splitting equally" : "Custom split"}</Eyebrow>
              <p className="mt-2 text-[15.5px]">
                {split.name} pays <span className="font-medium">{fmt(split.share)}</span>
              </p>
              <div className="mt-3 flex gap-5 text-[14.5px] font-medium text-(--mobile-primary)">
                <button onClick={() => setSheet("choose")}>Split differently</button>
                <button onClick={() => dispatch({ type: "customer/clear-split" })} style={{ color: C.fg3 }}>
                  Pay it all
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => splitBill && setSheet("choose")}
              disabled={!splitBill}
              className="mt-5 flex h-[54px] w-full items-center justify-between rounded-[12px] border px-5 text-[17px] font-medium text-(--mobile-primary) disabled:opacity-45"
              style={{ borderColor: tint(45) }}
            >
              Split the bill
              <Icon.Right className="size-5" />
            </button>
          )}

          {/* tip */}
          <TipPicker
            pct={tipPct}
            custom={tipCustom}
            onPct={(pc) => {
              setTipCustom(null);
              setTipPct(pc);
              // demo mode: say what a tip is; Not now changes nothing worth a caption
              if (pc > 0) showCaption(TIP_CAPTION);
            }}
            onCustom={(amount) => {
              setTipCustom(amount);
              if (amount) showCaption(TIP_CAPTION);
            }}
          />

          {/* payment method */}
          <p className={cn(SERIF, "mt-9 text-[25px] leading-none")}>Payment method</p>
          <div className="mt-3">
            {METHODS.map((m, i) => (
              <button
                key={m.id}
                onClick={() => setMethod(m.id)}
                className={cn("flex w-full items-center gap-3 py-4 text-left", i > 0 && "border-t")}
                style={{ borderColor: LINE }}
              >
                <span className="flex min-w-0 flex-1 items-center gap-2 text-[16px] font-normal">
                  {m.label}
                  {m.chip ? (
                    <span className="flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[10px] font-medium tracking-[0.18em] text-(--mobile-primary) uppercase" style={{ background: tint(10) }}>
                      <Icon.Check className="size-2.5" />
                      {m.chip}
                    </span>
                  ) : null}
                </span>
                {m.marks}
                <Radio on={method === m.id} />
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-3 border-t pt-5 text-[13.5px]" style={{ borderColor: LINE, color: C.fg2 }}>
            <Icon.Shield className="size-6 shrink-0" />
            Your payment is protected · Encrypted end to end
          </div>
        </div>
      </div>

      <GlassDock>
        <PrimaryButton onClick={pay} disabled={lines.length === 0} className="w-full">
          {partial ? "Pay balance" : "Pay"} {fmt(payable)}
        </PrimaryButton>
      </GlassDock>

      {sheet === "choose" ? (
        <VibeChooseSplitSheet
          onPick={(m) => {
            setMode(m);
            setSheet("split");
          }}
          onClose={() => setSheet(null)}
        />
      ) : null}
      {sheet === "split" ? (
        <VibeSplitBillSheet
          grand={grand}
          initial={mode}
          onClose={() => setSheet(null)}
          onConfirm={(plan) => {
            setSheet(null);
            dispatch({ type: "customer/start-split", plan });
          }}
        />
      ) : null}
    </VibeScreen>
  );
}

/** lokkee opens the tip at the one most tables give. */
const TIP_DEFAULT = 10;
const TIP_OPTIONS = [0, 5, 10, 15] as const;
const TIP_POPULAR = 10;

/**
 * lokkee's running bill v4 tip: a title and a note, four roomy chips (Not now, 5, 10, 15%) with
 * 10% marked Most tipped, and a custom amount under them. The chosen chip wears a cross; pressing
 * it again takes the tip off.
 */
function TipPicker({
  pct,
  custom,
  onPct,
  onCustom,
}: {
  pct: number;
  custom: number | null;
  onPct: (pct: number) => void;
  onCustom: (amount: number | null) => void;
}) {
  const [editing, setEditing] = useState(false);
  const showField = editing || custom !== null;

  return (
    <div className="mt-9">
      <p className={cn(SERIF, "text-[25px] leading-none")}>Tip to make the team&rsquo;s day</p>
      <p className="mt-2 text-[13px] font-light" style={{ color: C.fg3 }}>
        100% of your tip goes to our staff.
      </p>

      <div className="mt-4 grid grid-cols-4 gap-2">
        {TIP_OPTIONS.map((pc) => {
          const on = custom === null && pct === pc;
          return (
            <button
              key={pc}
              type="button"
              aria-pressed={on}
              onClick={() => onPct(on && pc !== 0 ? 0 : pc)}
              className={cn(
                "relative flex min-h-[56px] items-center justify-center rounded-[4px] px-1",
                pc === 0 ? "text-[15px] font-light" : "text-[18px] font-light",
              )}
              style={
                on
                  ? { background: tint(8), border: "1.5px solid var(--mobile-primary)", color: "var(--mobile-primary)" }
                  : { border: `1px solid ${LINE_2}`, color: C.fg }
              }
            >
              {pc ? `${pc}%` : "Not now"}
              {on && pc !== 0 ? (
                <span
                  aria-hidden
                  className="absolute -top-[9px] -right-[9px] flex size-[22px] items-center justify-center rounded-full"
                  style={{ background: C.bg, border: "1.5px solid var(--mobile-primary)" }}
                >
                  <Icon.Close className="size-3" />
                </span>
              ) : null}
              {pc === TIP_POPULAR ? (
                <span
                  className="absolute -bottom-[9px] left-1/2 -translate-x-1/2 rounded-[3px] px-2 pt-[3px] pb-[2.5px] text-[9.5px] leading-[1.2] font-semibold tracking-[0.1em] whitespace-nowrap text-[#2B1F0B] uppercase"
                  style={{ background: "linear-gradient(100deg,#D8B25A 0 40%,#F6E2A6 50%,#D8B25A 60% 100%)" }}
                >
                  Most tipped
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="mt-4">
        {showField ? (
          <label
            className="flex h-[48px] items-center gap-2 rounded-[4px] px-3.5"
            style={{ border: `1.5px solid ${custom !== null ? "var(--mobile-primary)" : LINE_2}` }}
          >
            <span className="text-[15px]" style={{ color: C.fg3 }}>
              SGD
            </span>
            <input
              autoFocus={editing}
              type="number"
              inputMode="decimal"
              min={0}
              placeholder="Enter amount"
              aria-label="Custom tip amount"
              value={custom ?? ""}
              onChange={(e) => {
                const v = e.target.value === "" ? null : Math.max(0, Math.round(Number(e.target.value) * 100) / 100);
                onCustom(v);
              }}
              onBlur={() => {
                if (custom === null) setEditing(false);
              }}
              className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-[#615746]/60"
            />
            <button
              type="button"
              aria-label="No tip"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onCustom(null);
                onPct(0);
                setEditing(false);
              }}
            >
              <Icon.Close className="size-4" />
            </button>
          </label>
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="flex items-center gap-1.5 text-[13px] font-medium text-(--mobile-primary)"
          >
            <Icon.Pencil className="size-4" />
            Custom amount
          </button>
        )}
      </div>
    </div>
  );
}

const LINE_2 = "rgba(34,27,20,.24)";

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span style={strong ? { color: C.fg } : undefined}>{k}</span>
      <span className="tabular-nums" style={strong ? { color: C.fg } : undefined}>
        {v}
      </span>
    </div>
  );
}
