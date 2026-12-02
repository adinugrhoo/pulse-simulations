"use client";

import { create } from "zustand";
import type { SimEvent } from "@/engine/events";

/** One demo caption: a headline under the devices, with an optional line explaining it. */
export type Caption = { title: string; body?: string };

type CaptionState = {
  caption?: Caption & { id: number };
  /** The POS overlay is up: the caption sits centred under its iPad instead of under the tablet. */
  centered: boolean;
  clear: () => void;
};

export const useCaption = create<CaptionState>((set) => ({
  caption: undefined,
  centered: false,
  clear: () => set({ caption: undefined }),
}));

let seq = 0;

/** Swap the caption. The same headline twice in a row keeps the one on screen, so it doesn't re-animate. */
export const showCaption = (c: Caption) => {
  const current = useCaption.getState().caption;
  if (current && current.title === c.title && current.body === c.body) return;
  seq += 1;
  useCaption.setState({ caption: { ...c, id: seq } });
};

/** The guest picked a tip on the running bill (a screen-local choice, so the bill shows it directly). */
export const TIP_CAPTION: Caption = {
  title: "Customer adds a tip for the team",
  body: "100% of the tip goes to the staff, and it shows in the tablet's payment summary",
};

/* The tablet floor's own controls: screen-local, so the floor shows these directly. */
export const SECTIONS_CAPTION: Caption = {
  title: "Staff switches between floor sections",
  body: "Every area of the venue, each with its vacant and allocated count",
};

export const sectionCaption = (name: string): Caption => ({
  title: `Staff jumps to ${name}`,
  body: "The floor scrolls straight to that section's tables",
});

const OCCUPANCY_CAPTIONS: Record<string, Caption> = {
  All: { title: "Staff sees every table on the floor", body: "Vacant and allocated together" },
  Vacant: { title: "Staff filters to vacant tables", body: "Free tables for the next party, at a glance" },
  Allocate: { title: "Staff filters to allocated tables", body: "Only the tables with guests seated" },
};

const PAYMENT_CAPTIONS: Record<string, Caption> = {
  All: { title: "Staff sees every table, paid or not", body: "Paid and unpaid together" },
  Paid: { title: "Staff filters to paid tables", body: "Bills settled through Pulse, ready to clear" },
  Unpaid: { title: "Staff filters to unpaid tables", body: "Tables still owing, part-paid ones included" },
};

export const occupancyCaption = (o: string) => OCCUPANCY_CAPTIONS[o];
export const paymentCaption = (p: string) => PAYMENT_CAPTIONS[p];

const PAID: Caption = {
  title: "Payment is completed",
  body: "Payment receipt printed automatically at this step from the Pulse device",
};

/**
 * What each sim event means to an audience. Events left out (navigation, steppers, notes) keep
 * the caption already on screen. The POS overlay and receipt print add their own captions when
 * they come up.
 */
export const captionFor = (event: SimEvent): Caption | undefined => {
  switch (event.type) {
    case "customer/scan-qr":
      return { title: "Customer scans the QR code at the table" };
    case "customer/login":
      return { title: "Customer signs in and table opens automatically on Pulse" };
    case "customer/open-item":
    case "customer/add-to-cart":
      return { title: "Customer browses the menu and adds dishes" };
    case "customer/open-cart":
      return { title: "Customer reviews the round before sending it" };
    case "customer/submit-order":
      return { title: "Order is sent to the kitchen", body: "Pulse chimes the new order on the waiter's tablet" };
    case "customer/call-waiter":
      return { title: "Customer calls the waiter from their phone" };
    case "customer/request-bill":
      return { title: "Customer views the bill on their phone", body: "Service charge and GST are added on the bill" };
    case "customer/start-split":
      return { title: "Customer splits the bill" };
    case "customer/pay-share":
      return { title: "Customer pays their share", body: "Pulse marks the table as partially paid" };
    case "customer/pay-bill":
    case "waiter/settle-bill":
      return PAID;
    case "waiter/open-table":
      return { title: "Staff opens a table for walk-in guests" };
    case "waiter/print-qr":
      return { title: "Pulse prints the table's QR code", body: "Guests scan it to order and pay from their phone" };
    case "waiter/select-table":
      return {
        title: "Staff opens the table on Pulse",
        body: "Guest list, guest summary and dish recommendations in one view",
      };
    case "waiter/open-pos":
      return { title: "Staff adds an order for the table" };
    case "waiter/add-to-cart":
      return { title: "Staff adds dishes to the order" };
    case "waiter/submit-order":
      return { title: "Staff sends the order to the kitchen" };
    case "waiter/close-table":
      return { title: "Staff closes the table", body: "The table is free for the next party" };
    default:
      return undefined;
  }
};
