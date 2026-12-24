import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/inter/400.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/800.css'
import '@fontsource/cormorant-garamond/600-italic.css'
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/700.css'
import '@fontsource/caveat/700.css'
import '@fontsource/lobster/400.css'
import '@fontsource/pangolin/400.css'
import '@fontsource/pacifico/400.css'
import '@fontsource/oswald/700.css'
import '@fontsource/rubik-bubbles/400.css'
import '@fontsource/yeseva-one/400.css'
import '@fontsource/shantell-sans/800.css'
import '@fontsource/press-start-2p/400.css'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/700.css'
import Root from './Root'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
