import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/manrope'
import { MotionConfig } from 'motion/react'
import { Toaster } from 'sonner'
import NavigationFeedback from '@/components/common/NavigationFeedback.jsx'
import '@/index.css'
import App from '@/App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <>
      <MotionConfig reducedMotion="user">
        <NavigationFeedback />
        <App />
      </MotionConfig>
      <Toaster position="top-right" richColors closeButton visibleToasts={3} />
    </>
  </StrictMode>,
)
