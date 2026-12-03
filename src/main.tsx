import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import { askPersistentStorage, db } from './lib/db'
import { startSync } from './lib/sync'
import './styles.css'

registerSW({ immediate: true })
if (import.meta.env.DEV) Object.assign(window, { db }) // for local testing only
askPersistentStorage()
startSync()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
