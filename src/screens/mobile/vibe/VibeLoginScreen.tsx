"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { useSim } from "@/engine/store";
import { useMenu } from "@/menu/hooks";
import type { Dish } from "@/menu/types";
import { VENUE, Wordmark } from "./brand";
import { AddSeal, C, Icon, SERIF, Shot, VibeScreen, fmt } from "./ui";

const MIN_PHONE_DIGITS = 8;

/**
 * lokkee's welcome gate: the room full-bleed, "Welcome to" over the wordmark, a
 * rail of plates to start with, then sign-in by phone or email. Pulse's login
 * event, guest and dishes; the backdrop is Pulse's own login film.
 */
export function VibeLoginScreen() {
  const dispatch = useSim((s) => s.dispatch);
  const menu = useMenu();
  const picks = menu.mobileDishes.filter((d) => !d.soldOut).slice(0, 6);
  const [mode, setMode] = useState<"phone" | "email">("phone");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const ready = mode === "phone" ? phone.length >= MIN_PHONE_DIGITS : /.+@.+\..+/.test(email);
  const login = () => dispatch({ type: "customer/login", guestName: "Adi", guests: 2 });
  const submit = () => ready && login();
  const startWith = (dish: Dish) => {
    login();
    dispatch({
      type: "customer/add-to-cart",
      line: { itemId: dish.id, name: dish.name, unitPrice: dish.price, qty: 1 },
    });
  };

  return (
    <VibeScreen>
      {/* the room, sharp at the top and dissolving into the paper */}
      <div className="absolute inset-x-0 top-0 h-[560px]">
        <Image src={VENUE.room} alt="" fill unoptimized className="object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.18)_0%,rgba(0,0,0,.05)_40%,rgba(241,236,227,0)_55%,#F1ECE3_100%)]" />
      </div>
      <div className="absolute inset-x-0 top-[330px] h-[260px] backdrop-blur-[14px] [mask-image:linear-gradient(180deg,transparent,#000_45%)]" />

      <div className="relative z-10 flex h-full flex-col">
        {/* language */}
        <div className="flex justify-end px-4 pt-3.5">
          <button
            className="flex h-[42px] items-center gap-2 rounded-full border border-white/70 px-4 text-[14px] backdrop-blur-md"
            style={{ background: "rgba(241,236,227,.72)", color: C.fg }}
          >
            <Icon.Globe className="size-[18px]" />
            English
            <Icon.Down className="size-4" />
          </button>
        </div>

        {/* welcome */}
        <div className="flex flex-col items-center pt-[64px]">
          <p className={cn(SERIF, "text-[27px] leading-none text-white [text-shadow:0_2px_14px_rgba(0,0,0,.45)]")}>
            Welcome to
          </p>
          <Wordmark className="mt-1 h-[140px] w-[330px]" />
        </div>

        <div className="mt-auto flex flex-col">
          {/* start with these */}
          <div className="flex items-center gap-2 px-[22px]">
            <p className={cn(SERIF, "text-[20px] leading-none")}>Start with these</p>
            <Icon.Sparkle className="size-4 text-(--mobile-primary)" />
          </div>
          <div className="mt-3.5 flex gap-3 overflow-x-auto px-[22px] pb-1 [scrollbar-width:none]">
            {picks.map((d) => (
              <div key={d.id} className="flex w-[104px] shrink-0 flex-col">
                <Shot src={d.image} alt={d.name} sizes="104px" className="h-[94px] w-[104px]">
                  <AddSeal onClick={() => startWith(d)} label={`Add ${d.name}`} className="absolute right-1.5 bottom-1.5 size-[26px]" />
                </Shot>
                <p className={cn(SERIF, "mt-2 line-clamp-2 text-[13.5px] leading-[1.18]")}>{d.name}</p>
                <p className="mt-1 text-[12px]" style={{ color: C.fg2 }}>
                  {fmt(d.price)}
                </p>
              </div>
            ))}
          </div>

          {/* sign in */}
          <div className="mt-5 flex gap-7 px-[22px]">
            {(["phone", "email"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={cn(SERIF, "relative pb-2 text-[17px] capitalize")}
                style={{ color: mode === m ? C.fg : C.fg3 }}
              >
                {m}
                {mode === m ? <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-(--mobile-primary)" /> : null}
              </button>
            ))}
          </div>

          <div className="mx-[22px] mt-3.5 flex h-[54px] items-center rounded-full border pr-1.5 pl-5" style={{ borderColor: "rgba(34,27,20,.16)", background: "rgba(247,243,235,.9)" }}>
            {mode === "phone" ? (
              <>
                <span className="flex items-center gap-1.5 text-[15px]">
                  <span className="relative h-[13px] w-[19px] overflow-hidden rounded-[2px]">
                    <Image src="/figma/mobile-login/flag.png" alt="SG" fill className="object-cover" />
                  </span>
                  +65
                  <Icon.Down className="size-3.5" />
                </span>
                <span className="mx-3.5 h-7 w-px" style={{ background: "rgba(34,27,20,.2)" }} />
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={15}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  onKeyDown={(e) => e.key === "Enter" && submit()}
                  placeholder="8123 4567"
                  className="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-[#615746]/60"
                />
              </>
            ) : (
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value.trim())}
                onKeyDown={(e) => e.key === "Enter" && submit()}
                placeholder="you@email.com"
                className="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-[#615746]/60"
              />
            )}
            <button
              onClick={submit}
              disabled={!ready}
              aria-label="Continue"
              className="flex size-[42px] shrink-0 items-center justify-center rounded-full bg-(--mobile-primary) text-white transition enabled:active:scale-95 disabled:opacity-35"
            >
              <Icon.Arrow className="size-[18px]" />
            </button>
          </div>

          <div className="flex items-center gap-2.5 px-[22px] pt-3.5 text-[12.5px]" style={{ color: C.fg2 }}>
            <Icon.User className="size-4 shrink-0" />
            <span>
              Stay signed in across restaurants powered by <b className="font-semibold">TabSquare</b>
            </span>
          </div>
          <button
            onClick={login}
            className="self-center pt-3 pb-6 text-[13px] underline decoration-[#615746]/50 underline-offset-4"
            style={{ color: C.fg3 }}
          >
            Continue as guest
          </button>
        </div>
      </div>
    </VibeScreen>
  );
}
