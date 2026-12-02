import { useState } from 'react'
import { Ban, Copy, Loader2, PauseCircle, PlayCircle, Printer, RefreshCw } from 'lucide-react'
import { renewCredential, setCredentialStatus, statusResult, useStore, type Credential, type LicenceStatus, type User } from '../store'
import { href } from '../router'
import { Btn, Card, QrImage, RESULT_LABEL, StatusChip, fmtDate, fmtTime, inputCls, resultChip } from '../ui'
import { t as tr } from '../i18n'

/** Credential panel (Figure 4.20, callouts 1-3): QR, key, digest, signature, status actions and history. */
export function CredentialPanel({ cred, user }: { cred: Credential; user: User }) {
  const allScans = useStore((s) => s.scans)
  const scans = allScans.filter((x) => x.credentialId === cred.id)
  const [action, setAction] = useState<LicenceStatus | 'RENEW' | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const live = statusResult(cred)
  async function confirm() {
    if (!action) return
    setBusy(true)
    const ok = action === 'RENEW' ? await renewCredential(cred.id, 1, user.name) : await setCredentialStatus(cred.id, action, reason.trim(), user.name)
    setBusy(false); if (ok) { setAction(null); setReason('') }
  }
  const label = { ACTIVE: tr('Reinstate'), SUSPENDED: tr('Suspend'), REVOKED: tr('Revoke'), EXPIRED: tr('Mark expired'), RENEW: tr('Renew for 1 year') }
  return (
    <div className="grid gap-5">
      <Card title={tr('Signed credential')} action={<StatusChip s={resultChip(live)} />}>
        <div className="grid gap-5 p-5 sm:grid-cols-[auto_1fr]">
          <div className="rounded-[14px] border border-[var(--bd-E1E8E6)] p-3"><QrImage text={cred.qrText} size={176} /></div>
          <dl className="grid content-start gap-2.5 text-[12.5px]">
            {[['Credential ID', cred.id], ['Signing key', `${cred.kid} (ECDSA P-256)`], ['SHA-256 digest', cred.payloadHash], ['Signature (base64url)', cred.signature], ['Issued', fmtTime(cred.issuedAt)], ...(live !== 'REVOKED' ? [['Valid until', fmtDate(cred.expiresAt)]] : [])].map(([k, v]) => (
              <div key={k}><dt className="font-semibold text-[var(--fg-5D7380)]">{tr(k)}</dt><dd className="mt-0.5 break-all font-mono text-[12px] text-[var(--fg-173B57)]">{v}</dd></div>
            ))}
          </dl>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-[var(--bd-EDF2F1)] px-5 py-3.5">
          <a href={href(`/certificate/${cred.id}`)} className="inline-flex items-center gap-2 rounded-[10px] bg-[var(--bg-173B57)] px-3.5 py-2 text-[13.5px] font-semibold text-white"><Printer size={16} />{tr('Print certificate')}</a>
          <Btn kind="secondary" onClick={() => navigator.clipboard?.writeText(cred.qrText)}><Copy size={16} />{tr('Copy QR text')}</Btn>
        </div>
      </Card>

      {user.role === 'ADMIN' && (
        <Card title={tr('Change status')}>
          <div className="p-5">
            <p className="text-[13px] text-[var(--fg-5D7380)]">{tr('Changes apply at the next scan; the printed certificate does not need replacing. Every change is written to the audit trail.')}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {cred.status !== 'SUSPENDED' && cred.status !== 'REVOKED' && <Btn kind="secondary" onClick={() => setAction('SUSPENDED')}><PauseCircle size={16} />{tr('Suspend')}</Btn>}
              {(cred.status === 'SUSPENDED') && <Btn kind="secondary" onClick={() => setAction('ACTIVE')}><PlayCircle size={16} />{tr('Reinstate')}</Btn>}
              {cred.status !== 'REVOKED' && <Btn kind="secondary" onClick={() => setAction('RENEW')}><RefreshCw size={16} />{tr('Renew')}</Btn>}
              {cred.status !== 'REVOKED' && <Btn kind="secondary" className="!text-[var(--fg-A3340B)]" onClick={() => setAction('REVOKED')}><Ban size={16} />{tr('Revoke')}</Btn>}
            </div>
            {action && (
              <div className="mt-4 rounded-[12px] bg-[var(--bg-F7FAF9)] p-4 ring-1 ring-[var(--bd-E1E8E6)]">
                <div className="text-[14px] font-bold">{label[action]}</div>
                {action !== 'RENEW'
                  ? <textarea autoFocus value={reason} onChange={(e) => setReason(e.target.value)} rows={2} className={inputCls + ' mt-2'} placeholder={tr('Reason (required), e.g. disciplinary inquiry KMPDC/DC/2026/041')} />
                  : <p className="mt-1 text-[13px] text-[var(--fg-5D7380)]">{tr('Re-signs the credential with the active key and a new expiry date. The QR code changes, so a new certificate should be printed.')}</p>}
                <div className="mt-3 flex gap-2">
                  <Btn kind={action === 'REVOKED' ? 'danger' : 'primary'} disabled={busy || (action !== 'RENEW' && reason.trim().length < 4)} onClick={confirm}>{busy && <Loader2 size={16} className="animate-spin" />}{tr('Confirm')}</Btn>
                  <Btn kind="ghost" onClick={() => setAction(null)}>{tr('Cancel')}</Btn>
                </div>
              </div>
            )}
          </div>
        </Card>
      )}

      <Card title={tr('Status history')}>
        <ol className="px-5 py-2">
          {cred.history.map((h, i) => <li key={i} className="flex items-start gap-3 border-b border-dashed border-[var(--bd-E1E8E6)] py-2.5 text-[13px] last:border-0"><StatusChip s={h.status} /><span className="flex-1">{tr(h.reason)}<span className="block text-[11.5px] text-[var(--fg-7C909B)]">{h.by} · {fmtTime(h.at)}</span></span></li>)}
        </ol>
      </Card>

      <Card title={tr('Recent verifications · {n}', { n: scans.length })}>
        <ul className="px-5 py-2">
          {scans.slice(-6).reverse().map((x) => <li key={x.id} className="flex items-center justify-between border-b border-dashed border-[var(--bd-E1E8E6)] py-2 text-[13px] last:border-0"><span>{fmtTime(x.at)} · {x.county ?? tr('location not shared')} · {x.channel === 'QR' ? 'QR' : tr('search')}</span><span className="text-[12px] font-semibold text-[var(--fg-5D7380)]">{RESULT_LABEL[x.result]}</span></li>)}
          {scans.length === 0 && <li className="py-3 text-[13px] text-[var(--fg-7C909B)]">{tr('Not scanned yet.')}</li>}
        </ul>
      </Card>
    </div>
  )
}
