import { useState } from 'react'
import { CheckCircle2, Flag, Link2 } from 'lucide-react'
import { PortalShell } from './PortalShell'
import { addReport, subjectName, useStore } from '../store'
import { COUNTIES } from '../lib/geo'
import { href } from '../router'
import { Btn, Field, inputCls } from '../ui'
import { t as tr } from '../i18n'

export default function Report({ query }: { query: URLSearchParams }) {
  const s = useStore((st) => st)
  const credId = query.get('cred')
  const scanId = query.get('scan')
  const cred = credId ? s.credentials.find((c) => c.id === credId) : undefined
  const scan = scanId ? s.scans.find((x) => x.id === scanId) : undefined
  function defaultCounty() {
    if (scan?.county) return scan.county
    if (cred) {
      if (cred.subjectType === 'PRACTITIONER') {
        const p = s.practitioners.find((x) => x.id === cred.subjectId)
        if (p?.county) return p.county
      } else {
        const f = s.facilities.find((x) => x.id === cred.subjectId)
        if (f?.county) return f.county
      }
    }
    return 'Nairobi'
  }
  const [name, setName] = useState(cred ? subjectName(cred) : '')
  const [cty, setCty] = useState(defaultCounty())
  const [desc, setDesc] = useState('')
  const [contact, setContact] = useState('')
  const [done, setDone] = useState('')
  const [sending, setSending] = useState(false)

  if (done) return (
    <PortalShell back="/" title={tr('Report a concern')}>
      <div className="px-6 py-12 text-center">
        <CheckCircle2 size={52} className="mx-auto text-[var(--fg-159F98)]" />
        <h1 className="mt-4 font-[Lexend] text-[24px] font-extrabold tracking-[-0.5px]">{tr('Thank you. Your report was sent.')}</h1>
        <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--fg-5D7380)]">{tr('County health inspectors will review it. Keep this reference if you contact them:')}</p>
        <p className="mx-auto mt-4 inline-block rounded-[10px] bg-[var(--surface)] px-4 py-2 font-mono text-[16px] font-bold ring-1 ring-[var(--bd-E1E8E6)]">{done.toUpperCase()}</p>
        <div className="mt-8"><a href={href('/')} className="font-semibold text-[var(--fg-159F98)]">{tr('Back to home')}</a></div>
      </div>
    </PortalShell>
  )

  return (
    <PortalShell back="/" title={tr('Report a concern')}>
      <form className="grid gap-4 px-5 py-6" onSubmit={async (e) => { e.preventDefault(); if (desc.trim().length < 10 || !name.trim()) return; setSending(true); const reference = await addReport({ credentialId: credId, scanId, subjectName: name, county: cty, description: desc, contact }); setSending(false); if (reference) setDone(reference) }}>
        <div>
          <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-[var(--bg-FDECE6)] text-[var(--fg-C2410C)]"><Flag size={22} /></span>
          <h1 className="mt-3 font-[Lexend] text-[22px] font-extrabold tracking-[-0.4px]">{tr('Report a suspected fake practitioner or facility')}</h1>
          <p className="mt-1 text-[14px] text-[var(--fg-5D7380)]">{tr('You do not need to give your name.')}</p>
        </div>
        {(cred || scan) && <p className="flex items-center gap-2 rounded-[10px] bg-[var(--bg-E3F5F2)] px-3 py-2 text-[12.5px] text-[var(--fg-0E6F69)]"><Link2 size={15} />{tr('Linked to your scan')}{scan ? ` at ${new Date(scan.at).toLocaleTimeString()}` : ''}{cred ? ` of credential ${cred.id}` : ''}</p>}
        <Field label={tr('Who or what is this about?')}><input required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder={tr('Name of person, clinic or pharmacy')} /></Field>
        <Field label={tr('County')}><select value={cty} onChange={(e) => setCty(e.target.value)} className={inputCls}>{COUNTIES.map((c) => <option key={c.name}>{c.name}</option>)}</select></Field>
        <Field label={tr('What happened?')}><textarea required minLength={10} maxLength={2000} value={desc} onChange={(e) => setDesc(e.target.value)} rows={5} className={inputCls} placeholder={tr('For example: the photo on the result did not match the person, or the clinic has no certificate on display.')} /></Field>
        <Field label={tr('Contact (optional)')} hint={tr('Only if you are happy for an inspector to follow up.')}><input value={contact} onChange={(e) => setContact(e.target.value)} className={inputCls} placeholder={tr('Phone or email')} /></Field>
        <Btn type="submit" kind="danger" full disabled={sending}><Flag size={17} />{tr('Send report')}</Btn>
      </form>
    </PortalShell>
  )
}
