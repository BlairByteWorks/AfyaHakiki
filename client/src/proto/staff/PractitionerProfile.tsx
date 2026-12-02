import { StaffShell, useStaff } from './StaffShell'
import { CredentialPanel } from './CredentialPanel'
import { credentialOf, statusResult, useStore } from '../store'
import { href } from '../router'
import { Avatar, CatTag, Card, fmtDate } from '../ui'
import { t as tr } from '../i18n'

export default function PractitionerProfile({ path, id }: { path: string; id: string }) {
  const user = useStaff()
  const s = useStore((st) => st)
  const p = s.practitioners.find((x) => x.id === id)
  if (!user) return null
  if (!p) return <StaffShell path={path} title={tr('Practitioner')}><p>{tr('Not found.')}</p></StaffShell>
  const cred = credentialOf(s, p.id)
  const isRevoked = (cred ? statusResult(cred) : p.status) === 'REVOKED'
  const facs = s.facilities.filter((f) => p.facilityIds.includes(f.id))
  const details: [string, React.ReactNode][] = [
    ['Registration no.', <span className="font-mono">{p.regNo}</span>],
    ['County', (p.counties && p.counties.length > 0 ? p.counties : [p.county]).join(', ')],
    ...(!isRevoked ? [['Licence expiry', fmtDate(p.licenceExpiry)] as [string, React.ReactNode]] : []),
    ['Record created', fmtDate(p.createdAt)],
    ...(!isRevoked ? [['Practises at', facs.map((f) => <a key={f.id} href={href(`/staff/facilities/${f.id}`)} className="block font-semibold text-[var(--fg-159F98)]">{f.name}</a>)] as [string, React.ReactNode]] : []),
    ['Photo', tr('Verified at registration')],
  ]
  return (
    <StaffShell path={path} title={tr('Practitioner profile')} actions={<a href={href('/staff/practitioners')} className="text-[13px] font-semibold text-[var(--fg-159F98)]">{tr('Registry')}</a>}>
      <div className="grid gap-5 xl:grid-cols-[1fr_1.25fr]">
        <div className="grid content-start gap-5">
          <Card>
            <div className="flex items-center gap-5 p-6">
              <Avatar src={p.photo} name={p.name} size={104} />
              <div><CatTag t={p.category} /><h2 className="mt-2 font-[Lexend] text-[24px] font-extrabold leading-tight tracking-[-0.5px]">{p.name}</h2><p className="text-[14px] text-[var(--fg-5D7380)]">{tr(p.specialty)}</p></div>
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-[var(--bd-EDF2F1)] p-6 text-[13.5px]">
              {details.map(([k, v], i) => <div key={i}><dt className="text-[12px] font-semibold text-[var(--fg-7C909B)]">{tr(k)}</dt><dd className="mt-0.5 font-semibold">{v}</dd></div>)}
            </dl>
          </Card>
        </div>
        {cred && <CredentialPanel cred={cred} user={user} />}
      </div>
    </StaffShell>
  )
}
