import { useState, useEffect, useRef } from "react";
import { Eye, Clock } from "lucide-react";

interface ViewingIndicatorProps {
  productId: string;
}

/** Simulated "people viewing" social proof indicator */
export const ViewingIndicator = ({ productId }: ViewingIndicatorProps) => {
  const [viewers, setViewers] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval>>(undefined);

  useEffect(() => {
    // Generate a consistent base count from product ID hash
    const hash = productId
      .split("")
      .reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const base = (hash % 12) + 3; // 3–14 viewers
    setViewers(base);

    // Subtle fluctuation every 8–15 seconds
    intervalRef.current = setInterval(() => {
      setViewers((prev) => {
        const delta = Math.random() > 0.5 ? 1 : -1;
        return Math.max(2, Math.min(20, prev + delta));
      });
    }, 8000 + Math.random() * 7000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [productId]);

  return (
    <div className="flex items-center gap-4 text-sm text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
        </span>
        <Eye className="h-3.5 w-3.5" />
        <span className="font-medium">{viewers} people</span> viewing now
      </span>
    </div>
  );
};
