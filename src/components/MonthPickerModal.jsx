import { useEffect, useState } from 'react';
import { useBackAwareClose, useRegisterBackClose } from '../context/BackStackContext';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MONTH_NAMES } from '../constants';
import ModalShell from './ui/ModalShell';

export default function MonthPickerModal({ isOpen, onClose, monthIndex, year, onSelect }) {
  const [pickMonth, setPickMonth] = useState(monthIndex);
  const [pickYear, setPickYear] = useState(year);

  useEffect(() => {
    if (!isOpen) return;
    setPickMonth(monthIndex);
    setPickYear(year);
  }, [isOpen, monthIndex, year]);

  const close = useBackAwareClose(onClose);
  useRegisterBackClose(isOpen, onClose);

  const handleApply = () => {
    onSelect(pickMonth, pickYear);
    close();
  };

  return (
    <ModalShell isOpen={isOpen} onClose={onClose} title="Go to Month" size="md">
      <section className="space-y-5">
        <section className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setPickYear((y) => y - 1)}
            className="w-10 h-10 flex items-center justify-center rounded-full text-textMuted active:bg-fill"
            aria-label="Previous year"
          >
            <ChevronLeft size={20} />
          </button>
          <p className="text-lg font-semibold text-textMain tabular-nums">{pickYear}</p>
          <button
            type="button"
            onClick={() => setPickYear((y) => y + 1)}
            className="w-10 h-10 flex items-center justify-center rounded-full text-textMuted active:bg-fill"
            aria-label="Next year"
          >
            <ChevronRight size={20} />
          </button>
        </section>

        <section className="grid grid-cols-3 gap-2">
          {MONTH_NAMES.map((name, index) => {
            const selected = pickMonth === index;
            return (
              <button
                key={name}
                type="button"
                onClick={() => setPickMonth(index)}
                className={`py-2.5 px-2 rounded-xl text-sm font-semibold transition-colors ${
                  selected
                    ? 'bg-accent text-[var(--color-accent-fg)]'
                    : 'bg-bgDeep border border-glassBorder text-textMain active:bg-fill'
                }`}
              >
                {name.slice(0, 3)}
              </button>
            );
          })}
        </section>

        <button
          type="button"
          onClick={handleApply}
          className="w-full py-3.5 rounded-xl bg-accent text-[var(--color-accent-fg)] hover:opacity-90 font-semibold text-sm"
        >
          Go to {MONTH_NAMES[pickMonth]} {pickYear}
        </button>
      </section>
    </ModalShell>
  );
}
