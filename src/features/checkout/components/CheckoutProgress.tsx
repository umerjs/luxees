import { Check } from "lucide-react";
import { motion } from "framer-motion";

interface Step {
  label: string;
  description: string;
}

interface CheckoutProgressProps {
  steps: Step[];
  currentStep: number;
}

export const CheckoutProgress = ({
  steps,
  currentStep,
}: CheckoutProgressProps) => {
  return (
    <div className="w-full max-w-3xl mx-auto p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center w-full gap-6 sm:gap-0">
        {steps.map((step, i) => {
          const isCompleted = i < currentStep;
          const isActive = i === currentStep;
          const isLast = i === steps.length - 1;

          return (
            <div
              key={step.label}
              className="flex flex-col sm:flex-row sm:flex-1 items-start sm:items-center relative pb-10 sm:pb-0"
            >
              {/* Responsive Connector Line */}
              {!isLast && (
                <div className="absolute left-5 sm:left-1/2 top-10 sm:top-5 bottom-0 sm:bottom-auto sm:w-full sm:h-0.5 w-0.5 bg-muted z-0 overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={isCompleted ? "completed" : "incomplete"}
                    variants={{
                      incomplete: { height: "0%", width: "0%" },
                      completed: { height: "100%", width: "100%" },
                    }}
                    transition={{ duration: 0.5, ease: "easeInOut" }}
                    className="absolute top-0 left-0 bg-primary"
                  />
                </div>
              )}

              {/* Step Circle */}
              <motion.div
                initial={false}
                animate={isActive ? { scale: [1, 1.1, 1] } : {}}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className={`relative z-10 flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all duration-300 ${
                  isCompleted
                    ? "bg-primary border-primary text-primary-foreground shadow-md shadow-primary/20"
                    : isActive
                      ? "border-primary bg-background text-primary ring-4 ring-primary/10 shadow-lg shadow-primary/10"
                      : "border-muted-foreground/20 bg-muted text-muted-foreground"
                }`}
              >
                {isCompleted ? (
                  <motion.div
                    initial={{ scale: 0, rotate: -45 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  >
                    <Check className="h-5 w-5" />
                  </motion.div>
                ) : (
                  <span className="text-sm font-bold">{i + 1}</span>
                )}
              </motion.div>

              {/* Step Text */}
              <div className="ml-4 sm:ml-0 sm:text-center sm:w-full sm:mt-3 flex flex-col">
                <p
                  className={`text-sm font-bold uppercase tracking-wider transition-colors duration-300 ${
                    isActive || isCompleted
                      ? "text-foreground"
                      : "text-muted-foreground/50"
                  }`}
                >
                  {step.label}
                </p>
                <p
                  className={`text-xs font-medium mt-1 transition-colors duration-300 ${
                    isActive
                      ? "text-primary"
                      : isCompleted
                        ? "text-muted-foreground"
                        : "text-muted-foreground/40"
                  }`}
                >
                  {isCompleted ? "Completed" : step.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
