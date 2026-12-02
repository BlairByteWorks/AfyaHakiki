import { useState } from 'react'
import { KeyRound, Loader2, RefreshCw, Save } from 'lucide-react'
import { StaffShell, useStaff } from './StaffShell'
import { rotateKey, updateThresholds, useStore } from '../store'
import { Btn, Card, Field, fmtTime, inputCls } from '../ui'
import { t as tr } from '../i18n'

export default function Settings({ path }: { path: string }) {
  const user = useStaff()
  const s = useStore((st) => st)
  const [t, setT] = useState(s.thresholds)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  if (!user) return null
  const num = (k: keyof typeof t) => (e: React.ChangeEvent<HTMLInputElement>) => { setT({ ...t, [k]: Number(e.target.value) }); setSaved(false) }
  return (
    <StaffShell path={path} title={tr('Keys and thresholds')}>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title={tr('Anomaly detection thresholds')}>
          <form className="grid gap-4 p-5" onSubmit={async (e) => { e.preventDefault(); const ok = await updateThresholds(t, user.name); setSaved(Boolean(ok)) }}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={tr('Minimum distance, Dmin (km)')} hint={tr('Absorbs GPS error and rounding')}><input type="number" min={1} step={0.5} value={t.dMinKm} onChange={num('dMinKm')} className={inputCls} /></Field>
              <Field label={tr('Maximum speed, Vmax (km/h)')} hint={tr('Above plausible road travel')}><input type="number" min={20} step={10} value={t.vMaxKmh} onChange={num('vMaxKmh')} className={inputCls} /></Field>
              <Field label={tr('Facility radius, R (km)')} hint={tr('Fallback radius when county metadata is absent')}><input type="number" min={0.5} step={0.5} value={t.radiusKm} onChange={num('radiusKm')} className={inputCls} /></Field>
              <Field label={tr('Distinct sites, N')} hint={tr('Within the window T')}><input type="number" min={2} value={t.maxSites} onChange={num('maxSites')} className={inputCls} /></Field>
              <Field label={tr('Window, T (minutes)')}><input type="number" min={5} step={5} value={t.windowMin} onChange={num('windowMin')} className={inputCls} /></Field>
            </div>
            <div className="flex items-center gap-3"><Btn type="submit"><Save size={16} />{tr('Save thresholds')}</Btn>{saved && <span className="text-[13px] font-semibold text-[var(--fg-0E6F69)]">{tr('Saved and audited. New scans use these values.')}</span>}</div>
          </form>
        </Card>
        <Card title={tr('Signing keys')} action={<Btn kind="secondary" disabled={busy} onClick={async () => { if (!confirm(tr('Generate a new ECDSA P-256 key and retire the current one? Existing certificates stay verifiable.'))) return; setBusy(true); await rotateKey(user.name); setBusy(false) }}>{busy ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}{tr('Rotate key')}</Btn>}>
          <ul>
            {s.keys.map((k) => (
              <li key={k.kid} className="border-b border-[var(--bd-EDF2F1)] px-5 py-4 last:border-0">
                <div className="flex items-center gap-2"><KeyRound size={16} /><span className="font-mono text-[13.5px] font-semibold">{k.kid}</span><span className={`rounded-full px-2 py-[2px] text-[11px] font-bold ${k.status === 'ACTIVE' ? 'bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]' : 'bg-[var(--bg-EAF1F2)] text-[var(--fg-5D7380)]'}`}>{tr(k.status.toLowerCase())}</span><span className="ml-auto text-[12px] text-[var(--fg-7C909B)]">{tr('created')} {fmtTime(k.createdAt)}</span></div>
                <div className="mt-2 break-all rounded-[8px] bg-[var(--bg-F7FAF9)] p-2.5 font-mono text-[11px] text-[var(--fg-3D5563)]">{tr('ES256 public key · x:')} {k.publicJwk.x}<br />{tr('y:')} {k.publicJwk.y}</div>
                <p className="mt-1.5 text-[11.5px] text-[var(--fg-7C909B)]">{k.status === 'ACTIVE' ? 'Private key held only by the Credential Signing Service; never stored with records or sent to clients.' : 'Retired: no longer signs; its public key still verifies earlier certificates.'}</p>
              </li>
            ))}
          </ul>
        </Card>
        <Card title={tr('Data retention')}>
          <div className="p-5 text-[13.5px] leading-relaxed text-[var(--fg-3D5563)]">{tr('Scan events and audit entries are append-only and kept for')} <b>{tr('{n} days', { n: s.retentionDays })}</b>{tr(', as agreed with the regulator (NFR11). Coordinates are stored rounded to 3 decimal places and device identifiers are hashed (NFR4).')}</div>
        </Card>
      </div>
    </StaffShell>
  )
}
