import { useState, useEffect, useRef } from "react";
import { Clock } from "lucide-react";

interface SaleCountdownProps {
  endsAt: string;
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const calcTimeLeft = (endsAt: string): TimeLeft | null => {
  const diff = new Date(endsAt).getTime() - Date.now();
  if (diff <= 0) return null;
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
};

export const SaleCountdown = ({ endsAt }: SaleCountdownProps) => {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(() =>
    calcTimeLeft(endsAt),
  );
  const intervalRef = useRef<ReturnType<typeof setInterval>>(undefined);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setTimeLeft(calcTimeLeft(endsAt));
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [endsAt]);

  if (!timeLeft) return null;

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-200 dark:border-rose-800">
      <Clock className="h-4 w-4 text-rose-500 shrink-0" />
      <span className="text-xs sm:text-sm font-semibold text-rose-600 dark:text-rose-400">
        Sale ends in
      </span>
      <div className="flex items-center gap-1 font-mono text-xs sm:text-sm font-bold text-rose-700 dark:text-rose-300">
        {timeLeft.days > 0 && <span>{timeLeft.days}d</span>}
        <span>{pad(timeLeft.hours)}h</span>
        <span>{pad(timeLeft.minutes)}m</span>
        <span>{pad(timeLeft.seconds)}s</span>
      </div>
    </div>
  );
};
