"use client";

import { useEffect, useState } from "react";
import { grandTotal as grandTotalOf, platformFee } from "@/engine/bill";
import { useSim } from "@/engine/store";
import type { CartLine } from "@/engine/types";
import { cn } from "@/lib/cn";
import { VENUE } from "./brand";
import { C, Eyebrow, GlassDock, Icon, LINE, OutlineButton, PrimaryButton, SERIF, Scallop, VibeScreen, WaitScreen, fmt, tint } from "./ui";

/** Figma 2099:11310's wait, in lokkee's interstitial: moves on to the bill by itself. */
export function VibeBillLoadingScreen() {
  const dispatch = useSim((s) => s.dispatch);
  useEffect(() => {
    const t = setTimeout(() => dispatch({ type: "sim/navigate", mobile: "bill" }), 1400);
    return () => clearTimeout(t);
  }, [dispatch]);
  return (
    <VibeScreen>
      <WaitScreen title="Checking your orders" sub="Pulling the table's bill together." />
    </VibeScreen>
  );
}

/** A share is being taken; on to the part-paid page by itself. */
export function VibePaymentProcessingScreen() {
  const dispatch = useSim((s) => s.dispatch);
  useEffect(() => {
    const t = setTimeout(() => dispatch({ type: "sim/navigate", mobile: "payment-partial" }), 2400);
    return () => clearTimeout(t);
  }, [dispatch]);
  return (
    <VibeScreen>
      <WaitScreen title="Taking your payment" sub="Please keep this page open, it only takes a moment." />
    </VibeScreen>
  );
}

/* ------------------------------- shared bits ------------------------------ */

function Hero({ label, amount, filled = true }: { label: string; amount: number; filled?: boolean }) {
  return (
    <div className="flex flex-col items-center px-6 pt-10 text-center">
      <div
        className={cn(
          "flex size-[46px] items-center justify-center rounded-full",
          filled ? "bg-(--mobile-primary) text-white" : "border-[1.5px] border-(--mobile-primary) text-(--mobile-primary)",
        )}
      >
        <Icon.Check className="size-6" />
      </div>
      <Eyebrow className="mt-5" style={{ color: C.fg2 }}>
        {label}
      </Eyebrow>
      <p className={cn(SERIF, "mt-2 text-[56px] leading-none tracking-[-0.02em]")}>{fmt(amount)}</p>
    </div>
  );
}

function EmailReceipt() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  return (
    <div className="flex flex-col items-center px-5">
      <button
        onClick={() => setOpen((o) => !o)}
        className="mt-5 flex h-[42px] items-center gap-2.5 rounded-full border px-5 text-[15px] font-medium text-(--mobile-primary)"
        style={{ borderColor: tint(40), background: tint(6) }}
      >
        <Icon.Mail className="size-[18px]" />
        {sent ? "Receipt sent" : "Get an email receipt?"}
        <Icon.Down className={cn("size-4 transition", open && "rotate-180")} />
      </button>
      {open && !sent ? (
        <div className="mt-3 flex h-[50px] w-full items-center rounded-full border pr-1.5 pl-4" style={{ borderColor: "rgba(34,27,20,.2)", background: C.surface }}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value.trim())}
            placeholder="you@email.com"
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-[#615746]/60"
          />
          <button
            disabled={!/.+@.+\..+/.test(email)}
            onClick={() => {
              setSent(true);
              setOpen(false);
            }}
            className="flex size-[38px] items-center justify-center rounded-full bg-(--mobile-primary) text-white disabled:opacity-35"
            aria-label="Send receipt"
          >
            <Icon.Arrow className="size-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Rating() {
  const [stars, setStars] = useState(0);
  return (
    <div className="mx-[18px] mt-7 flex flex-col items-center rounded-[22px] border px-5 py-5" style={{ borderColor: "rgba(34,27,20,.14)", background: "rgba(247,243,235,.7)" }}>
      <p className={cn(SERIF, "text-[19px]")}>{stars ? "Thank you for telling us" : "How was your visit?"}</p>
      <div className="mt-3 flex gap-5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setStars(n)} style={{ color: n <= stars ? "#C9A24B" : C.fg3 }}>
            <Icon.Star className="size-7" filled={n <= stars} />
          </button>
        ))}
      </div>
    </div>
  );
}

type ReceiptRow = { k: string; v: string; tone?: "strong" | "accent" };

/** The torn receipt at the foot of the success pages. */
function ReceiptCard({ title, meta, idLabel, id, status, lines, rows, total }: {
  title: string;
  meta: string;
  idLabel: string;
  id: string;
  status: string;
  lines: CartLine[];
  rows: ReceiptRow[];
  total: ReceiptRow;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? lines : lines.slice(0, 3);
  return (
    <div className="px-[18px] pt-7">
      <Scallop />
      <div className="px-5 pt-5 pb-6" style={{ background: C.surface }}>
        <p className={cn(SERIF, "text-center text-[24px] leading-none")}>{title}</p>
        <Eyebrow className="mt-2.5 text-center" style={{ color: C.fg2 }}>
          {meta}
        </Eyebrow>
        <div className="my-4 border-t border-dashed" style={{ borderColor: "rgba(34,27,20,.3)" }} />
        <div className="flex items-start justify-between">
          <div>
            <Eyebrow style={{ color: C.fg2 }}>{idLabel}</Eyebrow>
            <p className="mt-1 text-[16px] font-medium">#{id}</p>
          </div>
          <div className="text-right">
            <Eyebrow style={{ color: C.fg2 }}>Payment status</Eyebrow>
            <p className="mt-1 text-[16px] font-medium text-(--mobile-primary)">{status}</p>
          </div>
        </div>
        <div className="my-4 border-t border-dashed" style={{ borderColor: "rgba(34,27,20,.3)" }} />
        {lines.length === 0 ? (
          <p className="text-[14px]" style={{ color: C.fg3 }}>
            No plates recorded for this payment.
          </p>
        ) : (
          shown.map((l) => (
            <div key={l.lineId} className="flex items-baseline gap-3 py-1.5">
              <span className={cn(SERIF, "min-w-0 flex-1 text-[16px]")}>{l.name}</span>
              <span className="text-[14px]" style={{ color: C.fg3 }}>
                ×{l.qty}
              </span>
              <span className="w-[82px] text-right text-[15px] font-normal">{fmt(l.unitPrice * l.qty)}</span>
            </div>
          ))
        )}
        {lines.length > 3 ? (
          <button onClick={() => setAll((a) => !a)} className="mt-1 text-[14px] font-medium text-(--mobile-primary)">
            {all ? "Show fewer" : `Show all ${lines.length} plates`}
          </button>
        ) : null}
        <div className="my-4 border-t border-dashed" style={{ borderColor: "rgba(34,27,20,.3)" }} />
        <div className="flex flex-col gap-2.5 text-[14.5px]" style={{ color: C.fg2 }}>
          {rows.map((r) => (
            <div key={r.k} className="flex items-center justify-between">
              <span>{r.k}</span>
              <span className={cn("tabular-nums", r.tone === "accent" && "text-(--mobile-primary)")}>{r.v}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between border-t pt-4 text-[17px] font-normal" style={{ borderColor: LINE }}>
          <span>{total.k}</span>
          <span className="tabular-nums">{total.v}</span>
        </div>
      </div>
      <Scallop flip />
    </div>
  );
}

/* -------------------------------- the pages ------------------------------- */

/** lokkee's "Payment successful": the amount, email receipt, rating and the receipt. */
export function VibePaymentSuccessScreen() {
  const dispatch = useSim((s) => s.dispatch);
  const receipt = useSim((s) => s.customer.lastReceipt);

  if (!receipt) {
    return (
      <VibeScreen className="items-center justify-center p-8 text-center">
        <p className="text-[14px]" style={{ color: C.fg3 }}>
          No payment yet. Pay a bill from the bill page first.
        </p>
      </VibeScreen>
    );
  }

  const service = receipt.amount * 0.05;
  const gst = receipt.amount * 0.09;
  const grand = grandTotalOf(receipt.amount);
  const tip = receipt.tip ?? 0;

  return (
    <VibeScreen>
      <div className="flex-1 overflow-y-auto pb-32 [scrollbar-width:none]" style={{ background: "linear-gradient(180deg,#E7E4DA 0%,#F1ECE3 260px)" }}>
        <Hero label="Payment successful" amount={grand + tip} />
        <EmailReceipt />
        <Rating />
        <ReceiptCard
          title={VENUE.name}
          meta={`${receipt.tableLabel} · Queue ${receipt.queueNumber}`}
          idLabel="Order ID"
          id={receipt.orderId}
          status="Paid"
          lines={receipt.lines}
          rows={[
            { k: "Item total", v: fmt(receipt.amount) },
            { k: "Service charge", v: `+${fmt(service)}` },
            { k: "GST 9%", v: `+${fmt(gst)}` },
            ...(tip ? [{ k: "Tip", v: `+${fmt(tip)}` }] : []),
          ]}
          total={{ k: "Paid by card or wallet", v: fmt(grand + tip) }}
        />
      </div>
      <GlassDock>
        <PrimaryButton onClick={() => dispatch({ type: "sim/navigate", mobile: "menu" })} className="w-full">
          Start a new order
        </PrimaryButton>
      </GlassDock>
    </VibeScreen>
  );
}

/** A share is paid and the table still owes the rest. */
export function VibePaymentPartialScreen() {
  const dispatch = useSim((s) => s.dispatch);
  const r = useSim((s) => s.customer.lastPartial);

  if (!r) {
    return (
      <VibeScreen className="items-center justify-center p-8 text-center">
        <p className="text-[14px]" style={{ color: C.fg3 }}>
          No part payment yet.
        </p>
      </VibeScreen>
    );
  }

  const service = Math.round(r.items * 0.05 * 100) / 100;
  const gst = r.grand - r.items - service;
  const balanceDue = r.balance + platformFee(r.balance);

  return (
    <VibeScreen>
      <div className="flex-1 overflow-y-auto pb-44 [scrollbar-width:none]" style={{ background: "linear-gradient(180deg,#E7E4DA 0%,#F1ECE3 260px)" }}>
        <Hero label="Your share is paid" amount={r.share + r.fee} />
        <p className="mx-auto mt-3 max-w-[290px] text-center text-[14px] leading-relaxed" style={{ color: C.fg2 }}>
          Show this page to our floor staff. {fmt(r.balance)} is still open on {r.tableLabel}.
        </p>
        <EmailReceipt />
        <ReceiptCard
          title={VENUE.name}
          meta={`${r.tableLabel} · Part paid`}
          idLabel="Payment ID"
          id={r.orderId.replace("PAY-", "")}
          status="Part paid"
          lines={r.lines}
          rows={[
            { k: "Item total", v: fmt(r.items) },
            { k: "Service charge", v: `+${fmt(service)}` },
            { k: "GST 9%", v: `+${fmt(gst)}` },
            { k: "Grand total", v: fmt(r.grand) },
            { k: "Your share", v: fmt(r.share) },
            { k: "Platform fee", v: `+${fmt(r.fee)}` },
            { k: "Still open", v: fmt(r.balance), tone: "accent" },
          ]}
          total={{ k: "You paid", v: fmt(r.share + r.fee) }}
        />
      </div>
      <GlassDock className="flex flex-col gap-2.5">
        <PrimaryButton onClick={() => dispatch({ type: "sim/navigate", mobile: "bill" })} className="w-full">
          Pay the balance {fmt(balanceDue)}
        </PrimaryButton>
        <OutlineButton onClick={() => dispatch({ type: "sim/navigate", mobile: "menu" })} className="w-full">
          Back to the menu
        </OutlineButton>
      </GlassDock>
    </VibeScreen>
  );
}
