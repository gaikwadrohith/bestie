import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import '@fontsource-variable/bodoni-moda/wght.css'
import '@fontsource-variable/bodoni-moda/wght-italic.css'
import '@fontsource-variable/jost/index.css'
import '@fontsource/pinyon-script/400.css'
import '@fontsource/noto-serif-devanagari/400.css'
import '@fontsource/noto-serif-devanagari/600.css'
import '@fontsource/noto-serif-telugu/400.css'
import '@fontsource/noto-serif-telugu/600.css'
import '@fontsource/noto-serif-malayalam/400.css'
import '@fontsource/noto-serif-malayalam/600.css'
import '@fontsource/noto-nastaliq-urdu/400.css'
import '@fontsource/noto-nastaliq-urdu/700.css'
import '@fontsource/shippori-mincho/400.css'
import '@fontsource/shippori-mincho/600.css'
import './index.css'
import HomePage from './pages/HomePage'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <HomePage />
    </MotionConfig>
  </StrictMode>
)
