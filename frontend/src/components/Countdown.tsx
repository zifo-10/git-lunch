import React, { useState, useEffect, useCallback } from "react";
import { Clock } from "lucide-react";

interface CountdownProps {
  deadline: string;
  status: "open" | "closed";
  compact?: boolean;
  onExpire?: () => void;
}

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
}

export const Countdown: React.FC<CountdownProps> = ({
  deadline,
  status,
  compact = false,
  onExpire,
}) => {
  const calculateTimeRemaining = useCallback((): TimeRemaining => {
    if (status === "closed") {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true };
    }

    const total = Date.parse(deadline) - Date.now();
    if (total <= 0) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true };
    }

    const seconds = Math.floor((total / 1000) % 60);
    const minutes = Math.floor((total / 1000 / 60) % 60);
    const hours = Math.floor((total / (1000 * 60 * 60)) % 24);
    const days = Math.floor(total / (1000 * 60 * 60 * 24));

    return { days, hours, minutes, seconds, isExpired: false };
  }, [deadline, status]);

  const [time, setTime] = useState<TimeRemaining>(calculateTimeRemaining());

  useEffect(() => {
    setTime(calculateTimeRemaining());

    const timer = setInterval(() => {
      const remaining = calculateTimeRemaining();
      setTime(remaining);

      if (remaining.isExpired) {
        clearInterval(timer);
        if (onExpire) {
          onExpire();
        }
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [calculateTimeRemaining, onExpire]);

  if (time.isExpired) {
    return compact ? (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
        🔴 Closed
      </span>
    ) : (
      <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-rose-200 rounded-2xl bg-rose-50/50">
        <Clock className="w-8 h-8 text-rose-500 mb-2 animate-pulse" />
        <span className="text-lg font-bold text-rose-700">This session has closed.</span>
        <span className="text-xs text-rose-500 mt-1">No more orders can be submitted or edited.</span>
      </div>
    );
  }

  const padZero = (n: number) => n.toString().padStart(2, "0");

  if (compact) {
    let remainingStr = "";
    if (time.days > 0) remainingStr += `${time.days}d `;
    if (time.hours > 0 || time.days > 0) remainingStr += `${time.hours}h `;
    remainingStr += `${time.minutes}m ${time.seconds}s`;

    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
        🟢 {remainingStr} left
      </span>
    );
  }

  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center gap-2 mb-3">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
          <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
          Open & Accepting Orders
        </span>
      </div>
      <div className="grid grid-cols-4 gap-2 sm:gap-4 text-center">
        {[
          { label: "Days", val: time.days },
          { label: "Hours", val: time.hours },
          { label: "Minutes", val: time.minutes },
          { label: "Seconds", val: time.seconds },
        ].map((item, idx) => (
          <div key={idx} className="flex flex-col">
            <div className="bg-white border border-slate-100 rounded-2xl p-3 sm:p-4 shadow-soft min-w-[70px] sm:min-w-[90px]">
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
                {padZero(item.val)}
              </span>
            </div>
            <span className="text-[10px] sm:text-xs font-semibold text-slate-400 mt-2 uppercase tracking-wider">
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
