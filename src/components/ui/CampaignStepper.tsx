"use client";

export interface CampaignStepperProps {
  /** 1-based index of the active campaign step (1 to 5). */
  currentStep: number;
}

const STEPS = [
  { id: 1, label: "Event Brief", shortLabel: "Brief" },
  { id: 2, label: "Recommendations", shortLabel: "Channels" },
  { id: 3, label: "Asset Generation", shortLabel: "Drafts" },
  { id: 4, label: "Review & Approval", shortLabel: "Approval" },
  { id: 5, label: "Launch", shortLabel: "Launch" },
] as const;

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="currentColor"
      className="h-4 w-4"
    >
      <path
        fillRule="evenodd"
        d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export function CampaignStepper({ currentStep }: CampaignStepperProps) {
  const clampedStep = Math.min(Math.max(Math.round(currentStep), 1), STEPS.length);
  const activeStepMeta = STEPS[clampedStep - 1];
  const progressPercent = ((clampedStep - 1) / (STEPS.length - 1)) * 100;

  return (
    <nav
      aria-label="Campaign progress"
      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-xs sm:px-6 sm:py-5"
    >
      {/* Mobile summary header */}
      <div className="mb-3 flex items-center justify-between gap-2 md:hidden">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
            Step {clampedStep} of {STEPS.length}
          </p>
          <p className="text-sm font-semibold text-slate-900">
            {activeStepMeta.label}
          </p>
        </div>
        <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-teal-800 ring-1 ring-teal-600/15">
          {Math.round((clampedStep / STEPS.length) * 100)}%
        </span>
      </div>

      {/* Mobile compact progress bar */}
      <div
        aria-hidden="true"
        className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 md:hidden"
      >
        <div
          className="h-full rounded-full bg-teal-700 transition-all duration-300 ease-out"
          style={{ width: `${(clampedStep / STEPS.length) * 100}%` }}
        />
      </div>

      {/* Desktop connected progress rail */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-4 right-10 left-10 hidden h-0.5 bg-slate-200 md:block"
        >
          <div
            className="h-full bg-teal-700 transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <ol className="grid grid-cols-5 gap-1 md:gap-2">
          {STEPS.map((step) => {
            const isCompleted = step.id < clampedStep;
            const isActive = step.id === clampedStep;
            const isUpcoming = step.id > clampedStep;

            const circleClasses = isCompleted
              ? "bg-teal-700 text-white shadow-xs ring-2 ring-teal-700"
              : isActive
                ? "bg-white text-teal-800 shadow-xs ring-2 ring-teal-700 ring-offset-2 ring-offset-white"
                : "bg-slate-100 text-slate-400 ring-1 ring-slate-200";

            const labelClasses = isCompleted
              ? "font-medium text-teal-800"
              : isActive
                ? "font-semibold text-slate-900"
                : "font-medium text-slate-400";

            return (
              <li
                key={step.id}
                aria-current={isActive ? "step" : undefined}
                aria-disabled={isUpcoming ? "true" : undefined}
                className={`relative flex flex-col items-center text-center ${
                  isUpcoming ? "cursor-not-allowed select-none opacity-80" : ""
                }`}
              >
                <span
                  className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-all duration-200 ${circleClasses}`}
                >
                  {isCompleted ? <CheckIcon /> : step.id}
                </span>

                <span className={`mt-2 hidden text-xs tracking-tight sm:block md:text-[13px] ${labelClasses}`}>
                  <span className="hidden lg:inline">{step.label}</span>
                  <span className="lg:hidden">{step.shortLabel}</span>
                </span>

                {isActive && (
                  <span className="mt-1 hidden rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-teal-700 md:inline-flex">
                    Current
                  </span>
                )}

                <span className="sr-only">
                  {step.label}:{" "}
                  {isCompleted
                    ? "completed"
                    : isActive
                      ? "current step"
                      : "upcoming"}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}

export default CampaignStepper;
