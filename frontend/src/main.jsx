import React, { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ClerkProvider } from '@clerk/react'
import './index.css'
import App from './App.jsx'

const PUBLISHABLE_KEY =
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ||
  import.meta.env.CLERK_PUBLISHABLE_KEY ||
  import.meta.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
const rootEl = document.getElementById('root')
const root = createRoot(rootEl)

function Fatal({ title, detail }) {
  return (
    <div style={{fontFamily:'system-ui',padding:24,maxWidth:820,margin:'40px auto',lineHeight:1.5,color:'#0f172a'}}>
      <h1 style={{fontSize:22,marginBottom:10}}>{title}</h1>
      <p style={{marginBottom:12,color:'#475569'}}>The frontend loaded but could not start. Check Vercel env vars and redeploy.</p>
      {detail ? <pre style={{whiteSpace:'pre-wrap',background:'#fef2f2',border:'1px solid #fecaca',color:'#991b1b',padding:12,borderRadius:8,fontSize:12}}>{detail}</pre> : null}
      <p style={{marginTop:12,fontSize:13,color:'#475569'}}>Required Vercel env vars: <code>VITE_CLERK_PUBLISHABLE_KEY</code> (or <code>CLERK_PUBLISHABLE_KEY</code>), <code>VITE_API_BASE_URL</code></p>
      <button onClick={() => window.location.reload()} style={{marginTop:14,padding:'8px 14px',background:'#0f172a',color:'#fff',border:'none',borderRadius:8,cursor:'pointer'}}>Reload</button>
    </div>
  )
}

class RootErrorBoundary extends React.Component {
  constructor(props){ super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error){ return { error }; }
  componentDidCatch(error){ console.error('Root crash:', error); }
  render(){ return this.state.error ? <Fatal title="Frontend crashed" detail={this.state.error?.stack || this.state.error?.message || String(this.state.error)} /> : this.props.children; }
}

window.addEventListener('error', (e) => {
  if (rootEl && rootEl.childElementCount === 0) {
    root.render(<Fatal title="Frontend failed to start" detail={e?.error?.stack || e?.message || String(e)} />)
  }
})
window.addEventListener('unhandledrejection', (e) => {
  console.error('Unhandled rejection:', e.reason)
})

try {
  if (!PUBLISHABLE_KEY) {
    root.render(<Fatal title="Missing Clerk configuration" detail="Clerk publishable key is missing in the frontend build. Set VITE_CLERK_PUBLISHABLE_KEY (recommended) or CLERK_PUBLISHABLE_KEY in Vercel Environment Variables and redeploy (rebuild required)." />)
  } else {
    root.render(
      <StrictMode>
        <RootErrorBoundary>
          <ClerkProvider publishableKey={PUBLISHABLE_KEY} afterSignOutUrl="/">
            <App />
          </ClerkProvider>
        </RootErrorBoundary>
      </StrictMode>,
    )
  }
} catch (err) {
  root.render(<Fatal title="Frontend crashed during startup" detail={err?.stack || err?.message || String(err)} />)
}