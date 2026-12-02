/**
 * The waiter tapped Continue on the tablet's Payment Confirmed sheet: the POS comes up on that
 * table's check so the staff can settle it there. A window event keeps the screens free of any
 * stage import beyond this helper.
 */
const REVIEW = "pos:review";

export const requestPosReview = (tableId: string) =>
  window.dispatchEvent(new CustomEvent<string>(REVIEW, { detail: tableId }));

export const onPosReview = (fn: (tableId: string) => void) => {
  const handler = (e: Event) => fn((e as CustomEvent<string>).detail);
  window.addEventListener(REVIEW, handler);
  return () => window.removeEventListener(REVIEW, handler);
};
