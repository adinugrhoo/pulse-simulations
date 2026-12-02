"use client";

import { useMemo, useRef, useState } from "react";
import { modifierGroupsFor, standaloneCustomisationFor, type ModifierGroup } from "@/config/global/modifiers";
import { cn } from "@/lib/cn";
import { useSim } from "@/engine/store";
import { useMenu } from "@/menu/hooks";
import type { Dish } from "@/menu/types";
import { AddSeal, C, CAPS, GlassDock, Icon, LINE, PrimaryButton, Radio, SERIF, Shot, VibeScreen, fmt, tint } from "./ui";

type Picks = Record<string, string[]>;

const addonOf = (g: ModifierGroup, optionId: string) =>
  g.priceStyle === "addon" ? (g.options.find((o) => o.id === optionId)?.price ?? 0) : 0;

/**
 * lokkee's plate page: the photograph on top, a cream sheet with the name,
 * price, story and tags, then one block per choice group (Required badge,
 * radio rows), a special request, what goes well with it, and the glass bar
 * with quantity and Add. Choice groups are Pulse's own combo modifiers.
 */
export function VibeItemScreen() {
  const itemId = useSim((s) => s.customer.selectedItemId);
  // a fresh page per plate: "Often paired with" can open another one from here
  return <ItemPage key={itemId ?? "none"} itemId={itemId} />;
}

function ItemPage({ itemId }: { itemId?: string }) {
  const dispatch = useSim((s) => s.dispatch);
  const menu = useMenu();
  const dish = itemId ? menu.byId[itemId] : undefined;

  const groups = useMemo<ModifierGroup[]>(
    () => (dish ? (modifierGroupsFor(dish, menu) ?? standaloneCustomisationFor(dish)?.groups ?? []) : []),
    [dish, menu],
  );
  const [picks, setPicks] = useState<Picks>(() =>
    Object.fromEntries(groups.filter((g) => g.defaultOptionId).map((g) => [g.id, [g.defaultOptionId!]])),
  );
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [nudge, setNudge] = useState<string | null>(null);
  const groupRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const scroller = useRef<HTMLDivElement>(null);

  const visible = groups.filter(
    (g) => g.layout !== "hidden" && (!g.showWhen || picks[g.showWhen.groupId]?.includes(g.showWhen.optionId)),
  );
  const missing = visible.filter((g) => !g.optional && !(picks[g.id]?.length));
  const addons = visible.reduce((sum, g) => sum + (picks[g.id] ?? []).reduce((s, id) => s + addonOf(g, id), 0), 0);
  const pairs = useMemo(
    () => (dish ? menu.mobileDishes.filter((d) => d.id !== dish.id && !d.soldOut).slice(0, 4) : []),
    [dish, menu],
  );

  const back = () => dispatch({ type: "sim/navigate", mobile: "menu" });

  if (!dish) {
    return (
      <VibeScreen className="items-center justify-center p-8 text-center">
        <p className="text-[14px]" style={{ color: C.fg3 }}>
          Pick a plate from the menu first.
        </p>
      </VibeScreen>
    );
  }

  const unit = dish.price + addons;

  const toggle = (g: ModifierGroup, optionId: string) =>
    setPicks((p) => {
      const cur = p[g.id] ?? [];
      if (!g.multiple) return { ...p, [g.id]: cur[0] === optionId && g.optional ? [] : [optionId] };
      if (cur.includes(optionId)) return { ...p, [g.id]: cur.filter((x) => x !== optionId) };
      if (g.max && cur.length >= g.max) return p;
      return { ...p, [g.id]: [...cur, optionId] };
    });

  const add = () => {
    if (missing.length) {
      const first = missing[0]!;
      const el = groupRefs.current[first.id];
      if (el && scroller.current) scroller.current.scrollTo({ top: el.offsetTop - 12, behavior: "smooth" });
      setNudge(first.id);
      setTimeout(() => setNudge(null), 900);
      return;
    }
    const modifiers = visible.flatMap((g) =>
      (picks[g.id] ?? []).map((id) => g.options.find((o) => o.id === id)?.name ?? id),
    );
    dispatch({
      type: "customer/add-to-cart",
      line: {
        itemId: dish.id,
        name: dish.name,
        unitPrice: unit,
        qty,
        ...(modifiers.length ? { modifiers } : {}),
        ...(note.trim() ? { notes: note.trim() } : {}),
      },
    });
  };

  const addPair = (d: Dish) =>
    modifierGroupsFor(d, menu)
      ? dispatch({ type: "customer/open-item", itemId: d.id })
      : dispatch({ type: "customer/add-to-cart", line: { itemId: d.id, name: d.name, unitPrice: d.price, qty: 1 } });

  return (
    <VibeScreen>
      <div ref={scroller} className="relative flex-1 overflow-y-auto [scrollbar-width:none]">
        <Shot src={dish.image} alt={dish.name} sizes="375px" rounded="" className={cn("h-[290px] w-full", dish.soldOut && "grayscale")} />
        <button
          onClick={back}
          aria-label="Back"
          className="absolute top-4 left-4 z-10 flex size-[38px] items-center justify-center rounded-full border border-white/80 backdrop-blur-md"
          style={{ background: "rgba(241,236,227,.85)" }}
        >
          <Icon.Back className="size-5" />
        </button>

        <div className="relative -mt-6 rounded-t-[26px] pb-32" style={{ background: C.bg }}>
          {/* name, price, story */}
          <div className="px-[22px] pt-6 pb-6">
            <div className="flex items-start justify-between gap-4">
              <h1 className={cn(SERIF, "text-[29px] leading-[1.05]")}>{dish.name}</h1>
              <span className="shrink-0 pt-1.5 text-[17px] font-medium">{fmt(dish.price)}</span>
            </div>
            {dish.description ? (
              <p className="mt-3.5 text-[14.5px] leading-[1.6]" style={{ color: C.fg2 }}>
                {dish.description}
              </p>
            ) : null}
            {dish.tags?.length || dish.kcal ? (
              <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[13.5px] font-normal">
                {dish.tags?.[0] ? (
                  <span className="flex items-center gap-1 rounded-[6px] bg-[#E3C77A] px-2 py-0.5 font-semibold" style={{ color: C.fg }}>
                    <Icon.Flame className="size-3.5" />
                    {dish.tags[0]}
                  </span>
                ) : null}
                {dish.tags?.slice(1).map((t) => (
                  <span key={t} style={{ color: C.fg2 }}>
                    {t}
                  </span>
                ))}
                {dish.kcal ? (
                  <span style={{ color: C.fg3 }}>
                    {dish.tags?.length ? "· " : ""}
                    {dish.kcal} kCal
                  </span>
                ) : null}
              </div>
            ) : null}
            {dish.soldOut ? (
              <p className="mt-3 text-[13px] font-medium" style={{ color: C.flag }}>
                Sold out today
              </p>
            ) : null}
          </div>

          {/* choice groups */}
          {visible.map((g) => {
            const on = picks[g.id] ?? [];
            const done = g.optional || on.length > 0;
            const thumbs = g.options.every((o) => o.image);
            return (
              <div
                key={g.id}
                ref={(el) => {
                  groupRefs.current[g.id] = el;
                }}
                className={cn("border-t px-[22px] pt-6 pb-2 transition-colors", nudge === g.id && "bg-[#C5242D]/[0.06]")}
                style={{ borderColor: LINE }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className={cn(SERIF, "text-[25px] leading-none")}>{g.heading}</p>
                    <p className="mt-2 text-[14.5px]" style={{ color: C.fg3 }}>
                      {g.multiple ? (g.max ? `Choose up to ${g.max}` : "Choose any") : "Choose 1"}
                    </p>
                  </div>
                  {g.optional ? (
                    <span className={cn(CAPS, "rounded-[6px] px-2.5 py-1.5 text-[11px]")} style={{ background: C.surface2, color: C.fg3 }}>
                      Optional
                    </span>
                  ) : done ? (
                    <span className={cn(CAPS, "flex items-center gap-1 rounded-[6px] px-2.5 py-1.5 text-[11px] text-(--mobile-primary)")} style={{ background: tint(12) }}>
                      <Icon.Check className="size-3" />
                      Done
                    </span>
                  ) : (
                    <span className={cn(CAPS, "rounded-[6px] bg-(--mobile-primary) px-2.5 py-1.5 text-[11px] text-white", nudge === g.id && "animate-pulse")}>
                      Required
                    </span>
                  )}
                </div>
                <div className="mt-3">
                  {g.options.map((o, i) => {
                    const sel = on.includes(o.id);
                    const price = g.priceStyle === "addon" ? o.price : 0;
                    return (
                      <button
                        key={o.id}
                        onClick={() => toggle(g, o.id)}
                        className={cn("flex w-full items-center gap-3 py-4 text-left", i > 0 && "border-t")}
                        style={{ borderColor: LINE }}
                      >
                        {thumbs ? <Shot src={o.image} alt="" sizes="40px" className="size-10 shrink-0" rounded="rounded-[8px]" /> : null}
                        <span className="min-w-0 flex-1 text-[15.5px] font-normal">{o.name}</span>
                        {price > 0 ? (
                          <span className="text-[14.5px]" style={{ color: C.fg2 }}>
                            +{fmt(price)}
                          </span>
                        ) : null}
                        {g.multiple ? (
                          <span
                            className={cn(
                              "flex size-[22px] shrink-0 items-center justify-center rounded-[6px] border",
                              sel && "border-(--mobile-primary) bg-(--mobile-primary) text-white",
                            )}
                            style={sel ? undefined : { borderColor: "rgba(34,27,20,.3)" }}
                          >
                            {sel ? <Icon.Check className="size-3" /> : null}
                          </span>
                        ) : (
                          <Radio on={sel} />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* special request */}
          <div className="border-t px-[22px] pt-7 pb-7" style={{ borderColor: LINE }}>
            <p className={cn(SERIF, "text-[25px] leading-none")}>Add special request</p>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. No spring onion, please"
              className="mt-4 h-[50px] w-full rounded-[10px] border px-4 text-[15px] outline-none placeholder:text-[#615746]/60"
              style={{ borderColor: "rgba(34,27,20,.24)", background: C.surface }}
            />
          </div>

          {/* goes with */}
          {pairs.length ? (
            <div className="border-t pt-7" style={{ borderColor: LINE }}>
              <p className="px-[22px] text-[11.5px] font-medium tracking-[0.26em] uppercase" style={{ color: C.fg2 }}>
                Often paired with
              </p>
              <div className="mt-4 flex gap-3 overflow-x-auto px-[22px] [scrollbar-width:none]">
                {pairs.map((d) => (
                  <div key={d.id} className="flex w-[118px] shrink-0 flex-col">
                    <Shot src={d.image} alt={d.name} sizes="118px" className="size-[118px]">
                      <AddSeal onClick={() => addPair(d)} label={`Add ${d.name}`} className="absolute right-1.5 bottom-1.5" />
                    </Shot>
                    <p className={cn(SERIF, "mt-2 line-clamp-2 text-[15px] leading-[1.15]")}>{d.name}</p>
                    <p className="mt-1 text-[14px]">{fmt(d.price)}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <GlassDock className="flex items-center gap-2.5">
        <div
          className="flex h-[46px] w-[122px] shrink-0 items-center justify-between rounded-[12px] border px-2"
          style={{ borderColor: "rgba(34,27,20,.24)" }}
        >
          <button aria-label="One less" onClick={() => setQty((q) => Math.max(1, q - 1))} className="flex size-8 items-center justify-center">
            <Icon.Minus className="size-4" />
          </button>
          <span className="text-[17px] font-normal tabular-nums">{qty}</span>
          <button aria-label="One more" onClick={() => setQty((q) => q + 1)} className="flex size-8 items-center justify-center">
            <Icon.Plus className="size-4" />
          </button>
        </div>
        <PrimaryButton
          onClick={add}
          disabled={dish.soldOut}
          className={cn("h-[46px] min-w-0 flex-1", missing.length > 0 && "opacity-45")}
        >
          <span>Add</span>
          <span>{fmt(unit * qty)}</span>
        </PrimaryButton>
      </GlassDock>
    </VibeScreen>
  );
}
