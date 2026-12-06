import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/dm-sans/400.css'
import '@fontsource/dm-sans/500.css'
import '@fontsource/dm-sans/600.css'
import '@fontsource/dm-sans/700.css'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import '@fontsource/jetbrains-mono/700.css'
import './styles/tokens.css'
import './styles/app.css'
import { App } from './App'
import { webApi, resetDemo } from './web-api'

if (!window.api) window.api = webApi

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <div className="demo-badge" role="note">
      Web demo · data stays in this browser ·{' '}
      <button type="button" onClick={resetDemo}>
        Reset
      </button>
    </div>
  </StrictMode>
)
