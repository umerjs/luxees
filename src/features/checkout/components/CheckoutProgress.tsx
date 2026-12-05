import { Check } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { motion } from "framer-motion";

export interface CheckoutStep {
  label: string;
  description: string;
}

interface CheckoutProgressProps {
  steps: CheckoutStep[];
  currentStep: number;
  className?: string;
}

export const CheckoutProgress = ({
  steps,
  currentStep,
  className,
}: CheckoutProgressProps) => {
  return (
    <nav
      aria-label="Checkout progress"
      className={cn("w-full", className)}
      role="navigation"
    >
      <ol className="flex items-center justify-between w-full max-w-3xl mx-auto">
        {steps.map((step, index) => {
          const stepNumber = index + 1;
          const isCompleted = stepNumber < currentStep;
          const isActive = stepNumber === currentStep;
          const isUpcoming = stepNumber > currentStep;

          return (
            <li
              key={stepNumber}
              className={cn(
                "flex items-center relative",
                index < steps.length - 1 && "flex-1",
              )}
            >
              {/* Step Circle */}
              <div className="flex flex-col items-center gap-3 min-w-0 z-10">
                <motion.div
                  initial={false}
                  animate={{
                    scale: isActive ? 1.1 : 1,
                    boxShadow: isActive
                      ? "0 0 0 4px color-mix(in oklab, var(--primary) 10%, transparent)"
                      : "0 0 0 0px color-mix(in oklab, var(--primary) 0%, transparent)",
                  }}
                  transition={{ duration: 0.3 }}
                  className={cn(
                    "flex items-center justify-center rounded-full border-2 transition-all duration-300",
                    "w-12 h-12 md:w-14 md:h-14 font-bold",
                    isCompleted &&
                      "bg-primary border-primary text-primary-foreground",
                    isActive &&
                      "bg-primary border-primary text-primary-foreground scale-110",
                    isUpcoming &&
                      "bg-muted border-muted-foreground/30 text-muted-foreground",
                  )}
                  aria-current={isActive ? "step" : undefined}
                  aria-label={`Step ${stepNumber}: ${step.label}${isCompleted ? " (completed)" : isActive ? " (current)" : ""}`}
                >
                  {isCompleted ? (
                    <Check
                      className="h-6 w-6 md:h-7 md:h-7"
                      aria-hidden="true"
                    />
                  ) : (
                    <span className="text-base md:text-lg">{stepNumber}</span>
                  )}
                </motion.div>

                {/* Step Label */}
                <div className="flex flex-col items-center gap-1 text-center w-20 md:w-28">
                  <span
                    className={cn(
                      "text-xs md:text-sm font-bold transition-colors duration-300",
                      (isActive || isCompleted) && "text-foreground",
                      isUpcoming && "text-muted-foreground/60",
                    )}
                  >
                    {step.label}
                  </span>
                  <span
                    className={cn(
                      "text-[10px] md:text-xs transition-colors duration-300 hidden md:block",
                      (isActive || isCompleted) && "text-muted-foreground",
                      isUpcoming && "text-muted-foreground/50",
                    )}
                  >
                    {step.description}
                  </span>
                </div>
              </div>

              {/* Connector Line */}
              {index < steps.length - 1 && (
                <div
                  className="flex-1 h-0.5 mx-2 md:mx-4 relative"
                  aria-hidden="true"
                >
                  <div className="absolute inset-0 bg-muted-foreground/20" />
                  <motion.div
                    initial={false}
                    animate={{
                      scaleX: isCompleted ? 1 : 0,
                    }}
                    transition={{ duration: 0.5, ease: "easeInOut" }}
                    className="absolute inset-0 bg-primary origin-left"
                  />
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {/* Mobile-only current step indicator */}
      <div className="mt-4 text-center text-sm text-muted-foreground md:hidden">
        Step {currentStep} of {steps.length}
      </div>
    </nav>
  );
};
