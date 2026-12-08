import { Toaster } from 'sonner'
import { useTheme } from '@/context/ThemeContext'

export function ThemedToaster() {
  const { resolved } = useTheme()
  return <Toaster theme={resolved} position="top-center" richColors closeButton offset={72} />
}
