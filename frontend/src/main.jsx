import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { registerSW } from 'virtual:pwa-register'

// 서비스워커 등록 (PWA)
registerSW({
  onNeedRefresh() {},
  onOfflineReady() {
    console.log('Minseo Jr. 오프라인 준비 완료!')
  },
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)