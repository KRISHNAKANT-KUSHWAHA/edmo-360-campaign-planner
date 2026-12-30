"use client";

import { useState } from "react";
import { formatUsd, type ChannelKey, type ChannelSlice } from "./metrics";

export interface BudgetDistributionProps {
  totalBudgetCents: number;
  slices: ChannelSlice[];
}

const RADIUS = 74;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function BudgetDistribution({
  totalBudgetCents,
  slices,
}: BudgetDistributionProps) {
  const [activeChannel, setActiveChannel] = useState<ChannelKey | null>(null);

  const nonZeroSlices = slices.filter((slice) => slice.budgetCents > 0);
  const activeSlice = nonZeroSlices.find((s) => s.channel === activeChannel) ?? null;

  let cumulativeOffset = 0;

  return (
    <section
      aria-labelledby="budget-distribution-heading"
      className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <header className="mb-5 flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-700">
            Channel Mix
          </p>
          <h2
            id="budget-distribution-heading"
            className="mt-0.5 text-base font-semibold tracking-tight text-slate-900"
          >
            Budget Distribution
          </h2>
        </div>
        <span className="text-xs font-medium tabular-nums text-slate-500">
          {formatUsd(totalBudgetCents)}
        </span>
      </header>

      {totalBudgetCents <= 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 200 200"
            className="h-44 w-44"
          >
            <circle
              cx="100"
              cy="100"
              r={RADIUS}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="22"
              strokeDasharray="8 6"
            />
            <text
              x="100"
              y="96"
              textAnchor="middle"
              className="fill-slate-900 text-xl font-semibold"
            >
              $0
            </text>
            <text
              x="100"
              y="116"
              textAnchor="middle"
              className="fill-slate-500 text-xs"
            >
              No budget selected
            </text>
          </svg>
          <p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-500">
            Select channels and save budgets inside a campaign brief to view allocation by channel.
          </p>
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-between gap-6">
          {/* Interactive Native SVG Donut Chart */}
          <div className="relative flex items-center justify-center">
            <svg
              aria-hidden="true"
              viewBox="0 0 200 200"
              className="h-52 w-52 -rotate-90 overflow-visible"
            >
              <circle
                cx="100"
                cy="100"
                r={RADIUS}
                fill="none"
                stroke="#f1f5f9"
                strokeWidth="24"
              />
              {nonZeroSlices.map((slice) => {
                const segmentLength = (slice.percentage / 100) * CIRCUMFERENCE;
                const dashOffset = -cumulativeOffset;
                cumulativeOffset += segmentLength;

                const isHighlighted = activeChannel === slice.channel;
                const isDimmed = activeChannel !== null && !isHighlighted;

                return (
                  <circle
                    key={slice.channel}
                    cx="100"
                    cy="100"
                    r={RADIUS}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={isHighlighted ? 29 : 24}
                    strokeDasharray={`${segmentLength} ${CIRCUMFERENCE}`}
                    strokeDashoffset={dashOffset}
                    opacity={isDimmed ? 0.35 : 1}
                    onMouseEnter={() => setActiveChannel(slice.channel)}
                    onMouseLeave={() => setActiveChannel(null)}
                    className="cursor-pointer transition-all duration-200"
                  />
                );
              })}
            </svg>

            {/* Center readout */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                {activeSlice ? activeSlice.label : "Selected Total"}
              </p>
              <p className="mt-0.5 text-xl font-semibold tracking-tight tabular-nums text-slate-900">
                {formatUsd(activeSlice ? activeSlice.budgetCents : totalBudgetCents)}
              </p>
              <p className="text-xs font-medium tabular-nums text-teal-700">
                {activeSlice
                  ? `${Math.round(activeSlice.percentage)}% share`
                  : `${nonZeroSlices.length} active ${nonZeroSlices.length === 1 ? "channel" : "channels"}`}
              </p>
            </div>
          </div>

          {/* Interactive Color-Coded Legend */}
          <ul className="w-full space-y-2">
            {slices.map((slice) => {
              const isHighlighted = activeChannel === slice.channel;
              const isEmpty = slice.budgetCents === 0;
              return (
                <li key={slice.channel}>
                  <button
                    type="button"
                    disabled={isEmpty}
                    onMouseEnter={() => !isEmpty && setActiveChannel(slice.channel)}
                    onMouseLeave={() => setActiveChannel(null)}
                    onFocus={() => !isEmpty && setActiveChannel(slice.channel)}
                    onBlur={() => setActiveChannel(null)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                      isHighlighted
                        ? "bg-teal-50/80 ring-1 ring-teal-200"
                        : "hover:bg-slate-50"
                    } ${isEmpty ? "cursor-default opacity-50" : "cursor-pointer"}`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: slice.color }}
                      />
                      <span className="truncate font-medium text-slate-800">
                        {slice.label}
                      </span>
                    </span>

                    <span className="flex shrink-0 items-center gap-2.5 tabular-nums">
                      <span className="font-semibold text-slate-900">
                        {formatUsd(slice.budgetCents)}
                      </span>
                      <span className="w-9 text-right text-slate-500">
                        {Math.round(slice.percentage)}%
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

export default BudgetDistribution;
