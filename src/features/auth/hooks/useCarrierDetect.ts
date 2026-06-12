import { useState, useEffect, useRef } from "react";
import { supabase } from "@/shared/lib/supabase/client";
import type { Operator } from "@/shared/lib/phone";

interface UseCarrierDetectReturn {
  carrier: Operator | null;
  isChecking: boolean;
}

export const useCarrierDetect = (phone: string): UseCarrierDetectReturn => {
  const [carrier, setCarrier] = useState<Operator | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);

    const cleaned = phone.replace(/[\s()-]/g, "");
    if (cleaned.length < 10) {
      setCarrier(null);
      setIsChecking(false);
      return;
    }

    setIsChecking(true);

    timerRef.current = setTimeout(async () => {
      try {
        const { data } = await supabase.functions.invoke<
          { valid: boolean; detected: Operator | null } | { error: string }
        >("verify-operator", {
          body: { phone, operator: "Jazz" },
        });

        if (data && "detected" in data) {
          setCarrier(data.detected);
        } else {
          setCarrier(null);
        }
      } catch {
        setCarrier(null);
      } finally {
        setIsChecking(false);
      }
    }, 500);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [phone]);

  return { carrier, isChecking };
};
