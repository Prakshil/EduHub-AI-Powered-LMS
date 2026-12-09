import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ClerkProvider } from '@clerk/react'
import './index.css'
import App from './App.jsx'

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
const root = createRoot(document.getElementById('root'))

if (!PUBLISHABLE_KEY) {
  root.render(
    <div style={{fontFamily:'system-ui',padding:24,maxWidth:720,margin:'40px auto',lineHeight:1.5}}>
      <h1 style={{fontSize:24,marginBottom:12}}>Missing Clerk configuration</h1>
      <p>Set <code>VITE_CLERK_PUBLISHABLE_KEY</code> in <code>EduHub-AI-Powered-LMS/.env</code> and restart the dev server.</p>
      <p>Use the publishable key from Clerk app <code>app_3NBobCx1nZRASzMQdWsrQx1Al26</code>.</p>
    </div>
  )
} else {
  root.render(
    <StrictMode>
      <ClerkProvider publishableKey={PUBLISHABLE_KEY} afterSignOutUrl="/">
        <App />
      </ClerkProvider>
    </StrictMode>,
  )
}