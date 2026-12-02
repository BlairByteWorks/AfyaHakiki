import React, { useEffect } from 'react'
import ReactDOM from 'react-dom/client'
import Prototype from './proto/Prototype'
import './index.css'

function Root() {
  useEffect(() => {
    document.title = 'afyahakiki'
    let icon = document.querySelector<HTMLLinkElement>("link[rel*='icon']")
    if (!icon) {
      icon = document.createElement('link')
      icon.rel = 'icon'
      document.head.appendChild(icon)
    }
    icon.type = 'image/svg+xml'
    icon.href = '/favicon.svg'
  }, [])

  return <Prototype />
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>,
)
