import { useEffect } from 'react'
import { showNavigationNotification } from '@/lib/feedback.js'

export default function NavigationFeedback() {
  useEffect(() => showNavigationNotification(), [])
  return null
}
