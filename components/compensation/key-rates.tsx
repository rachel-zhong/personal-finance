"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { dollars, shortDate } from "@/lib/format";

/** big + unit: the monthly $; pct + pctUnit: the % shown just as big beside it; lines: the small details. */
export interface RateTile { label: string; big: string; unit?: string; pct?: string; pctUnit?: string; lines: string[] }
export interface KeyRatesData {
  tiles: RateTile[];
  takeHome?: { withBonus: number; withoutBonus: number; range: string; bonusAfterTax: number; ytd: number; pctWith: number | null; pctWithout: number | null;
    /** Averages over the same completed months: 401(k) you put in, and RSU shares kept after tax × 0.9. */
    k401PerMonth: number; rsuPerMonth: number;
    /** 401(k) as spendable money: pre-tax part less your cash-pay tax rate (k401TaxPct), Roth in full. */
    k401AfterTaxPerMonth: number; k401TaxPct: number | null };
  changes: { date: string; text: string }[];
}

function Figure({ value, caption }: { value: string; caption?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="sensitive whitespace-nowrap font-heading text-[24px] font-semibold leading-none tabular-nums">{value}</span>
      {caption && <span className="whitespace-nowrap text-[12px] text-muted-foreground">{caption}</span>}
    </div>
  );
}

/** One extra line under take-home: label left, a month amount right, a short meaning underneath. */
function Row({ label, value, note }: { label: string; value: string; note: React.ReactNode }) {
  return (
    <div className="flex flex-col">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-semibold text-ink-2">{label}</span>
        <span className="text-[15px] font-semibold tabular-nums"><span className="sensitive">{value}</span><span className="ml-1 text-[11px] font-normal text-muted-foreground">/mo</span></span>
      </div>
      <span className="text-[11px] text-muted-foreground">{note}</span>
    </div>
  );
}

function Tile({ t, children }: { t: RateTile; children?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 rounded-xl border border-border bg-card p-4">
      <span className="text-[13px] text-muted-foreground">{t.label}</span>
      {/* Two figures of equal weight, split by a thin upright divider; each has its caption underneath. */}
      <div className="flex flex-wrap items-stretch gap-x-3.5 gap-y-2 py-0.5">
        <Figure value={t.big} caption={t.unit} />
        {t.pct && <>
          <span aria-hidden="true" className="w-px self-stretch bg-border" />
          <Figure value={t.pct} caption={t.pctUnit} />
        </>}
      </div>
      {children}
      <div className="mt-1 flex flex-col gap-0.5 border-t border-hairline pt-2 text-xs text-ink-2">{t.lines.map((l, i) => <span key={i}>{l}</span>)}</div>
    </div>
  );
}

/** The numbers worth checking every year: 401(k), HSA/FSA, taxes, monthly take-home. Each tile: $ a month big; % · per paycheck · this year small. */
export default function KeyRates({ d }: { d: KeyRatesData }) {
  const [noBonus, setNoBonus] = useState(false);
  const th = d.takeHome;
  return (
    <section aria-label="Your rates" className="flex min-w-0 flex-col gap-3">
      <h2 className="text-base font-semibold">Your rates</h2>
      <div className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4", d.tiles.length + (th ? 1 : 0) >= 4 ? "xl:grid-cols-4" : "xl:grid-cols-3")}>
        {d.tiles.map((t) => <Tile key={t.label} t={t} />)}
        {th && (
          <Tile t={{ label: "Monthly take-home", big: dollars(noBonus ? th.withoutBonus : th.withBonus), unit: "a month",
            pct: (noBonus ? th.pctWithout : th.pctWith) != null ? `${noBonus ? th.pctWithout : th.pctWith}%` : undefined, pctUnit: "of base salary",
            lines: [`Average of ${th.range} (full months)`, `${dollars(th.ytd)} this year`] }}>
            {th.bonusAfterTax > 0 && (
              <label className="flex w-fit cursor-pointer items-center gap-2 py-1 text-xs font-semibold text-ink-2">
                <button type="button" role="switch" aria-checked={noBonus} onClick={() => setNoBonus(!noBonus)}
                  className={cn("tight relative h-5 w-9 flex-none rounded-full transition-colors", noBonus ? "bg-primary" : "bg-input")}>
                  <span className={cn("absolute top-0.5 size-4 rounded-full bg-card shadow transition-all", noBonus ? "left-[18px]" : "left-0.5")} />
                </button>
                Without one-time bonus
              </label>
            )}
            {(th.k401PerMonth > 0 || th.rsuPerMonth > 0) && (
              <div className="mt-1 flex flex-col gap-1.5 border-t border-hairline pt-2 text-xs">
                {th.k401PerMonth > 0 && (
                  <Row label="With 401(k)" value={dollars((noBonus ? th.withoutBonus : th.withBonus) + th.k401AfterTaxPerMonth)}
                    note={<>+<span className="sensitive">{dollars(th.k401AfterTaxPerMonth)}</span> of the <span className="sensitive">{dollars(th.k401PerMonth)}</span> you put in{th.k401TaxPct != null && <>, after {th.k401TaxPct}% tax</>}</>} />
                )}
                {th.rsuPerMonth > 0 && (
                  <Row label="RSUs kept" value={dollars(th.rsuPerMonth)} note="Stock after tax, less a 10% buffer" />
                )}
              </div>
            )}
          </Tile>
        )}
      </div>
      {d.changes.length > 0 && (
        <p className="text-xs text-muted-foreground">
          <span className="font-semibold text-ink-2">Changes: </span>
          {d.changes.map((c) => `${shortDate(c.date).replace(/, \d{4}$/, "")} ${c.text}`).join(" · ")}
        </p>
      )}
    </section>
  );
}
