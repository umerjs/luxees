"use client"

import type { ReactNode } from "react"
import dynamic from "next/dynamic"
import { QueryClientProvider } from "@tanstack/react-query"
import { Provider } from "react-redux"
import { queryClient } from "@/shared/lib/queryClient"
import { store } from "@/store"
import { AbilityProvider } from "@/app/providers/AbilityContext"
import { AuthProvider } from "@/app/providers/AuthContext"
import { CartProvider } from "@/app/providers/CartContext"
import { ThemeProvider } from "@/app/providers/ThemeContext"
import { StoreSettingsProvider } from "@/app/providers/StoreSettingsContext"
import { NotificationProvider, NotificationPermissionBanner } from "@/app/providers/NotificationProvider"
import ErrorBoundary from "@/app/providers/ErrorBoundary"
const LegacyRouter = dynamic(() => import("@/app/App"), { ssr: false })

export function LegacyApp({ children = null }: { children?: ReactNode }) {
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <ErrorBoundary>
          <ThemeProvider>
            <AuthProvider>
              <CartProvider>
                <AbilityProvider>
                  <StoreSettingsProvider>
                    <NotificationProvider>
                      <NotificationPermissionBanner />
                      <LegacyRouter />
                      {children}
                    </NotificationProvider>
                  </StoreSettingsProvider>
                </AbilityProvider>
              </CartProvider>
            </AuthProvider>
          </ThemeProvider>
        </ErrorBoundary>
      </QueryClientProvider>
    </Provider>
  )
}
