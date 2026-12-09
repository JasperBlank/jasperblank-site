import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import '@fontsource/barlow/400.css'
import '@fontsource/barlow/600.css'
import '@fontsource/barlow/700.css'
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700.css'
import './index.css'
import App from './App.jsx'


// Drawn in one go, before this script hands back to the browser: index.html holds the first frame
// until this script has run, so that frame already has the whole page in it. (Nothing here may
// wait for anything: the browser stops holding the frame at the first wait.)
const root = createRoot(document.getElementById('root'))
flushSync(() =>
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
)
performance.mark('page-drawn')
