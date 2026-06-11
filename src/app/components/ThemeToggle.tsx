import { Sun, Moon } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button } from "@/shared/ui/button";
import { useTheme } from "@/app/providers/ThemeContext";

export const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <motion.div whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}>
      <Button
        variant="ghost"
        size="icon"
        className="relative rounded-full h-10 w-10 text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all duration-200"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        <motion.div
          initial={false}
          animate={{ rotate: isDark ? 0 : 180, scale: isDark ? 1 : 0.8 }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className="absolute inset-0 flex items-center justify-center"
        >
          {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </motion.div>
      </Button>
    </motion.div>
  );
};
