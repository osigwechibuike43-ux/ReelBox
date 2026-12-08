import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { HelmetProvider } from 'react-helmet-async'
import App from './App'
import { SetupScreen } from '@/components/layout/SetupScreen'
import { AuthProvider } from '@/context/AuthContext'
import { ThemeProvider } from '@/context/ThemeContext'
import { ThemedToaster } from '@/components/layout/ThemedToaster'
import { isConfigured } from '@/lib/config'
import { queryClient } from '@/lib/queryClient'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HelmetProvider>
      <ThemeProvider>
        {isConfigured ? (
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <App />
              <ThemedToaster />
            </AuthProvider>
          </QueryClientProvider>
        ) : <SetupScreen />}
      </ThemeProvider>
    </HelmetProvider>
  </StrictMode>,
)
