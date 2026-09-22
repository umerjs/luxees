"use client";

import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "@/app/providers/AuthContext";
import { StoreSettingsProvider } from "@/app/providers/StoreSettingsContext";
import { ThemeProvider } from "@/app/providers/ThemeContext";
import { CartProvider } from "@/app/providers/CartContext";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MemoryRouter>
      <AuthProvider>
        <StoreSettingsProvider>
          <ThemeProvider>
            <CartProvider>{children}</CartProvider>
          </ThemeProvider>
        </StoreSettingsProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}
