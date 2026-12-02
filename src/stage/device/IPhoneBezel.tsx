import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * iPhone 14 Pro Max mockup from Figma "iPhone14 and 14 Pro - Dynamic Island Animation and
 * Mockup" (GAfsyV2COvrwAXdGqtQCyQ), node 111:52, with the file's iOS status bar (1:80) on the
 * glass above the screen. The file draws the phone at 1206 x 2484 around a 1097 x 2392 glass;
 * every number below is in those Figma pixels, scaled by K so the glass is as wide as the 375px
 * the mobile screens are authored at. The hardware is CSS, so it takes any screen size the way
 * the plain bezel does: straight edges stretch, corners and parts keep their size.
 */
const K = 375 / 1097;
const px = (figma: number) => figma * K;
const edge = (figma?: number) => (figma === undefined ? undefined : px(figma));

/** Side buttons stick out this far past the body (the power button 10.7, centred on 11.8 here). */
const BUTTON_OUT = 11.797;
/** Body edge to glass. The file's glass sits 1.5px right of centre; it's centred here. */
const BEZEL = { x: 43.4825, top: 47, bottom: 45 };

/** Room the hardware takes around the glass, in CSS px: each side (buttons included), top, bottom. */
export const IPHONE_FRAME = { x: px(BUTTON_OUT + BEZEL.x), top: px(BEZEL.top), bottom: px(BEZEL.bottom) };

/** "light": white bar, black text (light pages). "dark": black bar, white text (the Figma component). */
export type StatusBarTone = "light" | "dark";

/** Rim layers sit inside the body by this much (111:54 and 111:56 against 111:55). */
const RIM_INSET = `${px(2.186)}px ${px(3.217)}px`;

/** Antenna bands cut into the rim (111:61), against the body's edges. */
const ANTENNAS: (Partial<Record<"top" | "right" | "bottom" | "left", number>> & { w: number; h: number; a: number })[] = [
  { left: 238.773, bottom: 0, w: 15.784, h: 17.089, a: 0.95 }, // Bottom
  { left: 0, bottom: 249.307, w: 16.77, h: 14.074, a: 0.95 }, // Left-Bottom
  { left: 0, top: 250.31, w: 17.757, h: 20.105, a: 0.9 }, // Left-Top
  { right: 0, bottom: 249.307, w: 17.757, h: 14.074, a: 0.95 }, // Right-Bottom
  { right: 0, top: 251.314, w: 17.757, h: 19.1, a: 0.9 }, // Right
  { right: 235.9, top: 0, w: 18.743, h: 17.089, a: 0.9 }, // Top
];

/** Silence, volume up, volume down on the left; power on the right (111:68). */
const BUTTONS: { side: "left" | "right"; top: number; h: number }[] = [
  { side: "left", top: 480.25, h: 105.552 },
  { side: "left", top: 663.208, h: 196.026 },
  { side: "left", top: 900.447, h: 194.015 },
  { side: "right", top: 728.548, h: 297.557 },
];

/** Lit from the body's side: the light edge faces out. */
const buttonShadow = (dir: 1 | -1) =>
  [
    `inset 0 ${px(-2.959)}px 0 0 #bebdb8`,
    `inset 0 ${px(2.959)}px 0 0 #bebdb8`,
    `inset 0 ${px(7.892)}px ${px(1.973)}px 0 #282722`,
    `inset 0 ${px(-7.892)}px ${px(1.973)}px 0 #282722`,
    `inset ${dir * px(4.932)}px 0 ${px(3.946)}px 0 rgba(152,151,146,0.6)`,
    `inset ${dir * px(3.946)}px 0 0 0 #92918c`,
  ].join(", ");

const SF = '"SF Pro Text", -apple-system, BlinkMacSystemFont, system-ui, sans-serif';

/** Figma 1:80 "Property 1=Default", 390 x 60: time, Dynamic Island, signal / wifi / battery. */
function StatusBar({ height, tone }: { height: number; tone: StatusBarTone }) {
  const dark = tone === "dark";
  return (
    <div
      className={cn("relative w-full shrink-0 select-none", dark ? "bg-black text-white" : "bg-white text-black")}
      style={{ height }}
    >
      <p
        className="absolute top-5 left-[27px] h-5 w-[54px] text-center text-[17px] leading-[22px] font-semibold tracking-[-0.408px] whitespace-nowrap"
        style={{ fontFamily: SF, fontFeatureSettings: '"case" 1' }}
      >
        9:41
      </p>
      <div className="absolute top-3 left-1/2 h-9 w-[122px] -translate-x-1/2 rounded-[32px] bg-black">
        {/* eslint-disable-next-line @next/next/no-img-element -- device chrome, drawn at the SVG's own size */}
        <img
          src="/devices/iphone/status-bar-lens.svg"
          alt=""
          width={11}
          height={11}
          draggable={false}
          className="absolute top-3 left-[99px] max-w-none"
        />
      </div>
      {/* the icons are white in the file; black on a light bar */}
      {/* eslint-disable-next-line @next/next/no-img-element -- device chrome, drawn at the SVG's own size */}
      <img
        src="/devices/iphone/status-bar-icons.svg"
        alt=""
        width={77.4012}
        height={13}
        draggable={false}
        className={cn("absolute top-[23px] right-[26.6px] max-w-none", !dark && "invert")}
        style={{ width: 77.4012, height: 13 }}
      />
    </div>
  );
}

/**
 * The phone drawn into the frame's footprint (outerW x outerH). The glass holds the status bar
 * on top of the screen, which keeps its authored height and the frame's (fluid) width.
 */
export function IPhoneBezel({
  outerW,
  outerH,
  scale,
  screenW,
  screenH,
  statusBarHeight,
  statusBarTone,
  style,
  children,
}: {
  outerW: number;
  outerH: number;
  scale: number;
  screenW: number;
  screenH: number;
  statusBarHeight: number;
  statusBarTone: StatusBarTone;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <div
      className="absolute top-0 left-0 origin-top-left"
      style={{ width: outerW, height: outerH, transform: `scale(${scale})` }}
    >
      {/* body */}
      <div className="absolute inset-y-0" style={{ left: px(BUTTON_OUT), right: px(BUTTON_OUT) }}>
        <div
          aria-hidden
          className="pointer-events-none absolute"
          style={{
            inset: RIM_INSET,
            borderRadius: px(177.57),
            background: "#000",
            border: `${px(12.824)}px solid #373634`,
            boxShadow: `inset 0 0 ${px(0.986)}px ${px(14.797)}px #242223`,
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            borderRadius: px(169.678),
            border: `${px(1.973)}px solid #292824`,
            boxShadow: `inset 0 0 ${px(0.986)}px ${px(4.932)}px #474641`,
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute"
          style={{
            inset: RIM_INSET,
            borderRadius: px(169.678),
            border: `${px(3.946)}px solid #b5b5b5`,
            boxShadow: `inset 0 0 ${px(0.986)}px ${px(4.932)}px #afb0ab`,
          }}
        />
        {/* glass: status bar, then the screen */}
        <div
          className="absolute flex flex-col overflow-hidden bg-black"
          style={{
            left: px(BEZEL.x),
            right: px(BEZEL.x),
            top: px(BEZEL.top),
            bottom: px(BEZEL.bottom),
            borderRadius: px(123.321),
          }}
        >
          <StatusBar height={statusBarHeight} tone={statusBarTone} />
          <div className="relative shrink-0 overflow-hidden bg-white" style={{ ...style, width: screenW, height: screenH }}>
            {children}
          </div>
        </div>
        {ANTENNAS.map((band, i) => (
          <div
            key={i}
            aria-hidden
            className="pointer-events-none absolute"
            style={{
              top: edge(band.top),
              right: edge(band.right),
              bottom: edge(band.bottom),
              left: edge(band.left),
              width: px(band.w),
              height: px(band.h),
              background: `rgba(55,54,52,${band.a})`,
            }}
          />
        ))}
        {/* top speaker (111:79), in the bezel above the glass */}
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 -translate-x-1/2"
          style={{
            top: px(24.154),
            width: px(173),
            height: px(14.115),
            borderRadius: px(31.07),
            background: "#141414",
            border: `${px(1.036)}px solid #0e0e0e`,
            boxShadow: `inset ${px(-3.107)}px 0 0 0 #2a2a2a, inset ${px(3.107)}px 0 0 0 #2a2a2a, inset 0 0 ${px(5.178)}px ${px(1.036)}px #000`,
          }}
        />
      </div>
      {BUTTONS.map((b) => (
        <div
          key={b.top}
          aria-hidden
          className="pointer-events-none absolute"
          style={{
            left: b.side === "left" ? 0 : undefined,
            right: b.side === "right" ? px(BUTTON_OUT - 10.724) : undefined,
            top: px(b.top),
            width: px(11.838),
            height: px(b.h),
            borderRadius: px(3.946),
            background: "#666560",
            border: `${px(1.48)}px solid #7f7e79`,
            boxShadow: buttonShadow(b.side === "left" ? 1 : -1),
          }}
        />
      ))}
    </div>
  );
}
