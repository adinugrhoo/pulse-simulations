import Image from "next/image";
import type { Table } from "@/engine/types";
import { cn } from "@/lib/cn";
import { POS_STAFF, checkLabel } from "./data";

const ASSET = "/figma/pos";

/** One table as the POS floor map draws it; `check` set means it's seated with an open check. */
export type FloorTable = { table: Table; check?: number; timer?: string };

/**
 * Pulse Figma 1183:468 (Table Management, every table empty) and 3237:26 (an online order seated
 * Table 4): the restaurant POS's floor map, 1024 x 768. Rows run three square tables, a gap, then
 * three round ones, as on the Figma floor.
 */
export function PosFloor({
  tables,
  online,
  unseen,
  banner,
  seating,
  onDismissBanner,
  onOpenTable,
}: {
  tables: FloorTable[];
  /** Open checks that came in from Pulse. */
  online: number;
  /** Pulse orders the POS hasn't opened yet. */
  unseen: number;
  banner: boolean;
  /** Table turning from empty to seated right now: it pulses once as it flips. */
  seating?: string;
  onDismissBanner: () => void;
  onOpenTable: (tableId: string) => void;
}) {
  const rows: FloorTable[][] = [];
  for (let i = 0; i < tables.length; i += 6) rows.push(tables.slice(i, i + 6));

  return (
    <div className="flex size-full flex-col bg-[#1e1f22]">
      {/* 3237:75 online-order-notification */}
      <div
        className={cn(
          "relative flex w-full shrink-0 items-center justify-center gap-2 overflow-hidden bg-[#ba60c5] transition-[height] duration-500 ease-out",
          banner && unseen > 0 ? "h-[22px]" : "h-0",
        )}
      >
        <Image src={`${ASSET}/cloud-outline.svg`} alt="" width={22} height={18} className="h-[18px] w-[22px]" />
        <p className="text-[14px] font-medium whitespace-nowrap text-white">
          {unseen} New Online Order
        </p>
        <button type="button" onClick={onDismissBanner} className="absolute top-0 right-3 flex h-[22px] w-6 items-center justify-center" aria-label="Dismiss">
          <Image src={`${ASSET}/dismiss.svg`} alt="" width={14} height={14} className="size-[14px]" />
        </button>
      </div>

      {/* main-header */}
      <div className="relative h-[46px] w-full shrink-0 border-b border-[#ccc] bg-white">
        <div className="absolute top-[13px] left-4 flex items-center gap-3">
          <div className="flex items-center gap-1">
            <Image src={`${ASSET}/chevron-left.svg`} alt="" width={16} height={16} className="size-4" />
            <p className="text-[16px] font-medium whitespace-nowrap text-[#007aff]">Dashboard</p>
          </div>
          <Image src={`${ASSET}/file-text.svg`} alt="" width={18} height={20} className="h-5 w-[18px]" />
        </div>
        <p className="absolute top-3 left-1/2 -translate-x-1/2 text-center text-[18px] font-bold whitespace-nowrap text-[#1c1d21]">
          Table Management
        </p>
        <div className="absolute top-[13px] right-4 flex items-center gap-4">
          <Image src={`${ASSET}/file-text.svg`} alt="" width={18} height={20} className="h-5 w-[18px]" />
          <div className="flex items-center gap-1.5">
            <p className="text-[16px] font-medium whitespace-nowrap text-[#1c1d21]">{POS_STAFF}</p>
            <Image src={`${ASSET}/log-out.svg`} alt="" width={20} height={20} className="size-5" />
          </div>
        </div>
        {online > 0 && (
          <>
            {/* 3237:87 open-order-count, on the ticket icon */}
            <div className="animate-[pos-fade-in_400ms_ease-out_both] absolute top-1 left-[140px] flex h-4 min-w-4 items-center justify-center rounded-lg border-[1.5px] border-[#42b7d7] bg-white px-[3px]">
              <p className="text-[11px] font-medium whitespace-nowrap text-[#29a9cd]">{online}</p>
            </div>
            {/* 3237:82 online-order-badges */}
            <div className="animate-[pos-fade-in_400ms_ease-out_both] absolute top-[3px] left-[174px] flex w-[158px] flex-col items-start gap-0.5 overflow-hidden">
              <Badge>{online} Open Online Order</Badge>
              {unseen > 0 && <Badge>{unseen} New Online Order</Badge>}
            </div>
          </>
        )}
      </div>

      {/* tab-bar */}
      <div className="flex w-full shrink-0 items-center justify-between border-b border-[#ccc] bg-[#e3e5e8] px-4 py-2">
        <div className="flex items-center gap-4">
          <div className="rounded-[20px] border border-[#ccc] bg-white px-6 py-2">
            <p className="text-[14px] font-semibold whitespace-nowrap text-[#1c1d21]">Tables</p>
          </div>
          <div className="flex items-center rounded-[20px] bg-[#d1d4d9] p-[3px]">
            <div className="flex items-center gap-1.5 rounded-[18px] bg-white px-4 py-1.5">
              <Image src={`${ASSET}/grid.svg`} alt="" width={14} height={14} className="size-[14px]" />
              <p className="text-[13px] font-semibold whitespace-nowrap text-[#1c1d21]">Floor</p>
            </div>
            <div className="flex items-center gap-1.5 px-4 py-1.5">
              <Image src={`${ASSET}/list.svg`} alt="" width={14} height={14} className="size-[14px]" />
              <p className="text-[13px] font-medium whitespace-nowrap text-[#6e7582]">List</p>
            </div>
          </div>
        </div>
        <p className="text-[16px] font-semibold whitespace-nowrap text-[#007aff]">New Order</p>
      </div>

      {/* floor-map-canvas */}
      <div className="min-h-0 w-full flex-1 overflow-y-auto p-10">
        <div className="flex flex-col gap-10">
          {rows.map((row, r) => (
            <div key={r} className="flex items-center gap-10">
              {row.map((t, i) => (
                <FloorTableButton
                  key={t.table.id}
                  t={t}
                  round={i >= 3}
                  gapBefore={i === 3}
                  seating={seating === t.table.id}
                  onOpen={() => onOpenTable(t.table.id)}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* warning-toast */}
      <div className="flex w-full shrink-0 items-center justify-center bg-[#d93b30] px-4 py-2.5">
        <p className="flex-1 text-center text-[13px] font-medium text-white">
          Printer and card swipe will not work unless you connect to the correct Revel Wireless Network.
        </p>
      </div>
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-[19px] items-center justify-center overflow-hidden rounded-xl bg-[#ba60c5] px-1">
      <p className="text-[12px] font-medium whitespace-nowrap text-white">{children}</p>
    </div>
  );
}

function FloorTableButton({
  t,
  round,
  gapBefore,
  seating,
  onOpen,
}: {
  t: FloorTable;
  round: boolean;
  gapBefore: boolean;
  seating: boolean;
  onOpen: () => void;
}) {
  const seated = t.check !== undefined;
  return (
    <>
      {gapBefore && <div className="h-px w-[60px] shrink-0" />}
      <button
        type="button"
        onClick={seated ? onOpen : undefined}
        className={cn(
          "relative flex shrink-0 items-center justify-center border-4 transition-[background-color,border-color] duration-700 ease-out",
          round ? "size-[110px] rounded-[55px]" : "h-[75px] w-[100px] rounded-xl",
          seated ? "cursor-pointer border-white bg-[#00a7d5]" : "cursor-default border-transparent bg-[#879faf]",
          seating && "animate-[pos-seat_900ms_ease-out]",
        )}
      >
        <div className="text-center text-[14px] font-semibold whitespace-nowrap text-white">
          <p className="leading-[17px]">{t.table.label}</p>
          {seated && <p className="animate-[pos-fade-in_500ms_ease-out_both] leading-[17px]">{checkLabel(t.check!)}</p>}
        </div>
        {seated && t.timer && (
          // 3237:89 table-order-timer, hanging off the table's bottom edge
          <div
            className="animate-[pos-fade-in_500ms_ease-out_both] absolute h-[19px] w-[62px] overflow-hidden rounded bg-white"
            style={round ? { left: 20 - 4, top: 99 - 4 } : { left: 19 - 4, top: 64 - 4 }}
          >
            <div className="absolute top-0 left-0 h-[19px] w-5 bg-[#999]" />
            <p className="absolute top-px left-[23px] text-[13px] font-medium whitespace-nowrap text-[#222]">{t.timer}</p>
          </div>
        )}
      </button>
    </>
  );
}
