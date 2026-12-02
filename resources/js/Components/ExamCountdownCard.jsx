import { useState } from "react";
import { router } from "@inertiajs/react";
import { Popover, PopoverButton, PopoverPanel } from "@headlessui/react";
import { Cog6ToothIcon } from "@heroicons/react/24/outline";

// "2026-12-13" -> "dom., 13 de dez. de 2026", read as UTC so no timezone shifts the day.
const formatExamDate = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("pt-BR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

function DateSettings({ exam }) {
  const [date, setDate] = useState(exam.date ?? "");
  const save = (value, close) =>
    router.patch(
      `/planos/${exam.plan_id}/prova`,
      { exam_date: value || null },
      { preserveScroll: true, onSuccess: close },
    );

  return (
    <Popover className="relative">
      <PopoverButton
        aria-label="Definir data da prova"
        className="rounded-md p-1 text-slate-400 hover:bg-white/60 hover:text-slate-600 focus:outline-none"
      >
        <Cog6ToothIcon className="h-5 w-5" />
      </PopoverButton>
      <PopoverPanel
        anchor="bottom end"
        className="z-40 w-64 rounded-xl border border-slate-200 bg-white p-4 shadow-lg [--anchor-gap:6px] focus:outline-none"
      >
        {({ close }) => (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              save(date, close);
            }}
          >
            <label
              htmlFor="exam-date"
              className="text-sm font-medium text-slate-700"
            >
              Data da prova
            </label>
            <input
              id="exam-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full rounded-lg border-slate-200 text-sm focus:border-brand-600 focus:ring-brand-600"
            />
            <div className="mt-3 flex justify-end gap-2">
              {exam.date && (
                <button
                  type="button"
                  onClick={() => save(null, close)}
                  className="rounded-lg px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
                >
                  Remover
                </button>
              )}
              <button
                type="submit"
                disabled={!date}
                className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
              >
                Salvar
              </button>
            </div>
          </form>
        )}
      </PopoverPanel>
    </Popover>
  );
}

function Countdown({ days }) {
  if (days === null) {
    return <p className="text-sm text-slate-600">Defina a data da prova</p>;
  }
  if (days < 0) {
    return (
      <p className="text-sm font-semibold text-slate-600">Prova realizada</p>
    );
  }
  if (days === 0) {
    return <p className="text-2xl font-bold text-brand-600">É hoje!</p>;
  }

  return (
    <>
      <p className="text-xs text-slate-500">Faltam</p>
      <p className="text-3xl font-bold leading-tight text-brand-600">{days}</p>
      <p className="text-xs text-slate-500">
        {days === 1 ? "dia para a prova" : "dias para a prova"}
      </p>
    </>
  );
}

/** Home card: days left until the active plan's exam, with a gear to set the date. */
export default function ExamCountdownCard({ exam }) {
  return (
    <div className="flex overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex min-w-0 flex-1 flex-col justify-center p-5">
        <p className="line-clamp-2 text-base font-bold leading-tight text-slate-800" title={exam.title}>
          {exam.title}
        </p>
        <p className="text-sm text-slate-500">
          {exam.date ? formatExamDate(exam.date) : "Data da prova não definida"}
        </p>
      </div>
      <div className="relative flex w-32 shrink-0 flex-col justify-center border-l border-slate-200 bg-brand-50 p-4">
        <div className="absolute right-2 top-2">
          <DateSettings key={exam.date ?? "none"} exam={exam} />
        </div>
        <Countdown days={exam.days_left} />
      </div>
    </div>
  );
}
