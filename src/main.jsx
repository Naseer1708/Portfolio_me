import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/bodoni-moda/500.css'
import '@fontsource/bodoni-moda/700.css'
import '@fontsource/instrument-serif/400-italic.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import './index.css'
import { loadWorld } from './world.js'

// load the pre-baked terrain first (fast), then mount the app
loadWorld().then(() => import('./App.jsx')).then(({ default: App }) => createRoot(document.getElementById('root')).render(<App />))
