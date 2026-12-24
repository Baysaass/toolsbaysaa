import { useEffect, useState, useSyncExternalStore } from 'react'
import App from './App'
import { CertificateApp } from './certificate/CertificateApp'
import { ReceiptApp } from './receipt/ReceiptApp'

type Tool = 'carton' | 'receipt' | 'certificate'
const TOOLS: { id: Tool; hash: string; label: string }[] = [
  { id: 'carton', hash: '#sav', label: 'Сав' },
  { id: 'receipt', hash: '#barimt', label: 'Баримт' },
  { id: 'certificate', hash: '#urgumjlal', label: 'Өргөмжлөл' },
]

const subscribe = (change: () => void) => {
  window.addEventListener('hashchange', change)
  return () => window.removeEventListener('hashchange', change)
}
// The tool is kept in the address, so each one can be shared as its own link.
const current = (): Tool => TOOLS.find((t) => t.hash === location.hash)?.id ?? 'carton'

function Brand({ tool }: { tool: Tool }) {
  return (
    <div className="brand">
      <strong>
        baysaass<em>.tools</em>
      </strong>
      <nav aria-label="Хэрэгслүүд">
        {TOOLS.map((t) => (
          <a key={t.id} href={t.hash} aria-current={tool === t.id ? 'page' : undefined}>
            {t.label}
          </a>
        ))}
      </nav>
    </div>
  )
}

export default function Root() {
  const tool = useSyncExternalStore(subscribe, current)
  // A tool is built on its first visit and then only hidden, so work in it survives switching.
  const [visited, setVisited] = useState<Tool[]>([tool])
  useEffect(() => {
    setVisited((v) => (v.includes(tool) ? v : [...v, tool]))
  }, [tool])

  return (
    <>
      {visited.includes('carton') && (
        <div hidden={tool !== 'carton'}>
          <App nav={<Brand tool={tool} />} active={tool === 'carton'} />
        </div>
      )}
      {visited.includes('receipt') && (
        <div hidden={tool !== 'receipt'}>
          <ReceiptApp nav={<Brand tool={tool} />} />
        </div>
      )}
      {visited.includes('certificate') && (
        <div hidden={tool !== 'certificate'}>
          <CertificateApp nav={<Brand tool={tool} />} />
        </div>
      )}
    </>
  )
}
