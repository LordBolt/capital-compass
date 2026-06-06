import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MONTH_NAMES } from '../constants';
import { isCurrentMonth } from '../utils/monthKeys';
import MonthPickerModal from './MonthPickerModal';

export default function MonthStepper({
  monthIndex,
  year,
  onPrev,
  onNext,
  onJumpToday,
  onJumpToMonth,
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const isToday = isCurrentMonth(monthIndex, year);

  return (
    <>
      <section className="max-w-2xl mx-auto px-4 py-3 pb-4">
        <section className="flex items-center justify-center gap-1">
          <button
            type="button"
            onClick={onPrev}
            className="w-9 h-9 shrink-0 flex items-center justify-center rounded-full text-textMuted active:bg-fill"
            aria-label="Previous Month"
          >
            <ChevronLeft size={22} />
          </button>

          <section className="flex flex-col items-center w-[11rem] shrink-0">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="month-selector py-1.5 text-center rounded-xl active:opacity-90 transition-opacity"
              aria-label="Choose Month and Year"
            >
              <p className="text-lg font-semibold text-textMain leading-tight truncate px-1">
                {MONTH_NAMES[monthIndex]}
              </p>
              <p className="text-sm text-textMuted tabular-nums">{year}</p>
            </button>
            {!isToday && (
              <button
                type="button"
                onClick={onJumpToday}
                className="text-xs text-accent font-semibold mt-0.5 py-0.5"
              >
                Today
              </button>
            )}
          </section>

          <button
            type="button"
            onClick={onNext}
            className="w-9 h-9 shrink-0 flex items-center justify-center rounded-full text-textMuted active:bg-fill"
            aria-label="Next Month"
          >
            <ChevronRight size={22} />
          </button>
        </section>
      </section>

      <MonthPickerModal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        monthIndex={monthIndex}
        year={year}
        onSelect={onJumpToMonth}
      />
    </>
  );
}
