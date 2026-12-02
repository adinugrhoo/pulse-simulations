"use client";

import { useEffect, useMemo, useState } from "react";
import { cartTotal } from "@/engine/reducer";
import { useSim } from "@/engine/store";
import { modifierGroupsFor } from "@/config/global/modifiers";
import { cn } from "@/lib/cn";
import { useMenu } from "@/menu/hooks";
import type { Dish } from "@/menu/types";
import {
  AddSeal,
  C,
  CAPS,
  GlassDock,
  Icon,
  LINE,
  OutlineButton,
  PrimaryButton,
  SERIF,
  Scallop,
  Shot,
  TitleBar,
  VibeScreen,
  WaitScreen,
  fmt,
} from "./ui";

/** How long lokkee's "Sending to the kitchen" holds before the order lands. */
const SEND_MS = 1400;

/**
 * lokkee's "This round" sheet as a page: what goes well with it, then the round
 * as a torn receipt (lines with Edit and a stepper, add more, special request,
 * item total) and the glass bar that sends it. Service charge and GST land on the View Bill page.
 */
export function VibeCartScreen() {
  const dispatch = useSim((s) => s.dispatch);
  const cart = useSim((s) => s.customer.cart);
  const menu = useMenu();
  const [sending, setSending] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [request, setRequest] = useState("");

  const inCart = useMemo(() => new Set(cart.map((l) => l.itemId)), [cart]);
  const goesWell = useMemo(() => menu.mobileDishes.filter((d) => !inCart.has(d.id) && !d.soldOut).slice(0, 6), [menu, inCart]);

  // items only: service charge and GST are added on the View Bill page
  const total = cartTotal(cart);

  useEffect(() => {
    if (!sending) return;
    const t = setTimeout(() => dispatch({ type: "customer/submit-order" }), SEND_MS);
    return () => clearTimeout(t);
  }, [sending, dispatch]);

  const back = () => dispatch({ type: "sim/navigate", mobile: "menu" });
  const add = (d: Dish) =>
    modifierGroupsFor(d, menu)
      ? dispatch({ type: "customer/open-item", itemId: d.id })
      : dispatch({ type: "customer/add-to-cart", line: { itemId: d.id, name: d.name, unitPrice: d.price, qty: 1 } });

  if (sending) {
    return (
      <VibeScreen>
        <WaitScreen title="Sending to the kitchen" sub="This only takes a few seconds." />
      </VibeScreen>
    );
  }

  return (
    <VibeScreen>
      <TitleBar title="This round" onBack={back} />

      <div className="flex-1 overflow-y-auto [scrollbar-width:none]" style={{ background: "#DDD6CA" }}>
        {cart.length === 0 ? (
          <div className="flex flex-col items-center gap-5 px-8 py-20 text-center" style={{ background: C.bg }}>
            <p className={cn(SERIF, "text-[24px]")}>Nothing on this round yet</p>
            <p className="text-[14px]" style={{ color: C.fg3 }}>
              Add a plate or two from the menu and it will show up here.
            </p>
            <PrimaryButton onClick={back} className="w-full">
              Browse the menu
            </PrimaryButton>
          </div>
        ) : (
          <>
            {/* goes well with */}
            {goesWell.length ? (
              <div className="pt-5 pb-6" style={{ background: C.bg }}>
                <div className="relative pl-[20px]">
                  <span className="absolute top-0.5 bottom-0.5 left-0 w-[3px] bg-(--mobile-primary)" />
                  <p className={cn(SERIF, "text-[20px] leading-tight")}>Goes well with your round</p>
                </div>
                <div className="mt-4 flex gap-3 overflow-x-auto px-[20px] [scrollbar-width:none]">
                  {goesWell.map((d) => (
                    <div key={d.id} className="flex w-[92px] shrink-0 flex-col">
                      <Shot src={d.image} alt={d.name} sizes="92px" className="size-[92px]">
                        <AddSeal onClick={() => add(d)} label={`Add ${d.name}`} className="absolute right-1 bottom-1 size-7" />
                      </Shot>
                      <p className={cn(SERIF, "mt-2 line-clamp-2 text-[14px] leading-[1.15]")}>{d.name}</p>
                      <p className="mt-1 text-[13px]">{fmt(d.price)}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* the round, as a receipt */}
            <div className="px-3.5 pt-5 pb-36">
              <Scallop />
              <div className="px-5 pt-5 pb-6" style={{ background: C.surface }}>
                <p className={cn(SERIF, "text-[24px] leading-none")}>My order</p>

                <div className="mt-5 flex flex-col">
                  {cart.map((line) => {
                    const dish = menu.byId[line.itemId];
                    const sub = [...(line.modifiers ?? []), ...(line.notes ? [`“${line.notes}”`] : [])].join(", ");
                    return (
                      <div key={line.lineId} className="flex flex-col gap-4 border-b pb-5 not-first:pt-5" style={{ borderColor: LINE }}>
                        <div className="flex items-start gap-4">
                          <div className="min-w-0 flex-1">
                            <p className={cn(SERIF, "text-[17px] leading-[1.15]")}>{line.name}</p>
                            {sub ? (
                              <p className="mt-1.5 text-[14px] leading-snug" style={{ color: C.fg3 }}>
                                {sub}
                              </p>
                            ) : null}
                          </div>
                          <Shot src={dish?.image} alt={line.name} sizes="62px" className="size-[62px] shrink-0" rounded="rounded-[12px]" />
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="flex-1 text-[15px]">{fmt(line.unitPrice * line.qty)}</span>
                          {/* the sim has no line editing: Edit renders, as on Pulse's own cart */}
                          <span
                            className={cn(CAPS, "flex h-10 items-center rounded-[10px] border px-3.5 text-[11px]")}
                            style={{ borderColor: "rgba(34,27,20,.24)", color: C.fg2 }}
                          >
                            Edit
                          </span>
                          <div className="flex h-10 w-[112px] items-center justify-between rounded-[10px] border border-(--mobile-primary) px-1.5 text-(--mobile-primary)">
                            <button
                              aria-label={line.qty === 1 ? "Remove" : "One less"}
                              onClick={() => dispatch({ type: "customer/decrement-cart-line", lineId: line.lineId })}
                              className="flex size-7 items-center justify-center"
                            >
                              {line.qty === 1 ? <Icon.Trash className="size-[18px]" /> : <Icon.Minus className="size-4" />}
                            </button>
                            <span className="text-[16px] font-normal tabular-nums" style={{ color: C.fg }}>
                              {line.qty}
                            </span>
                            <button
                              aria-label="One more"
                              onClick={() => dispatch({ type: "customer/increment-cart-line", lineId: line.lineId })}
                              className="flex size-7 items-center justify-center"
                            >
                              <Icon.Plus className="size-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between border-b py-5" style={{ borderColor: LINE }}>
                  <p className="text-[14.5px]" style={{ color: C.fg2 }}>
                    Want to add more plates?
                  </p>
                  <OutlineButton onClick={back} className="h-10 px-4 text-[11px]">
                    Add more
                  </OutlineButton>
                </div>

                <div className="border-b" style={{ borderColor: LINE }}>
                  <button onClick={() => setRequestOpen((o) => !o)} className="flex w-full items-center justify-between py-5">
                    <span className={cn(SERIF, "text-[19px]")}>Special request</span>
                    <Icon.Down className={cn("size-5 transition", requestOpen && "rotate-180")} />
                  </button>
                  {requestOpen ? (
                    <input
                      value={request}
                      onChange={(e) => setRequest(e.target.value)}
                      placeholder="Anything the kitchen should know"
                      className="mb-5 h-[46px] w-full rounded-[10px] border px-3.5 text-[14.5px] outline-none placeholder:text-[#615746]/60"
                      style={{ borderColor: "rgba(34,27,20,.24)", background: C.bg }}
                    />
                  ) : null}
                </div>

                <div className="mt-7 mb-4 border-t border-dashed" style={{ borderColor: "rgba(34,27,20,.3)" }} />
                <div className="flex items-center justify-between">
                  <span className={cn(SERIF, "text-[19px]")}>This round</span>
                  <span className="text-[19px] font-normal">{fmt(total)}</span>
                </div>
              </div>
              <Scallop flip />
            </div>
          </>
        )}
      </div>

      {cart.length ? (
        <GlassDock className="flex flex-col gap-3 px-3.5 pt-4 pb-3.5">
          <div className="flex items-center justify-between px-1">
            <span className={cn(SERIF, "text-[19px]")} style={{ color: C.fg2 }}>
              This round
            </span>
            <span className="text-[19px] font-normal">{fmt(total)}</span>
          </div>
          <PrimaryButton onClick={() => setSending(true)} className="w-full">
            Send to the kitchen
          </PrimaryButton>
        </GlassDock>
      ) : null}
    </VibeScreen>
  );
}
