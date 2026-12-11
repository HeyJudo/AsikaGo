import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig, useReducedMotion } from 'motion/react'
import { RouterProvider } from 'react-router'
import { AuthProvider } from './AuthProvider'
import { router } from './router'

const queryClient = new QueryClient()

export function App() {
  // reducedMotion="user" only stops transform and layout animations. This stops the rest (fades, heights).
  const reducedMotion = useReducedMotion() ?? false

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user" skipAnimations={reducedMotion}>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </MotionConfig>
    </QueryClientProvider>
  )
}
