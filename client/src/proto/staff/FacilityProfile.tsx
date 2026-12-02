import { StaffShell, useStaff } from './StaffShell'
import { CredentialPanel } from './CredentialPanel'
import { credentialOf, statusResult, useStore } from '../store'
import { href } from '../router'
import { Avatar, CatTag, Card, MapView, fmtDate } from '../ui'
import { t as tr } from '../i18n'

export default function FacilityProfile({ path, id }: { path: string; id: string }) {
  const user = useStaff()
  const s = useStore((st) => st)
  const f = s.facilities.find((x) => x.id === id)
  if (!user) return null
  if (!f) return <StaffShell path={path} title={tr('Facility')}><p>{tr('Not found.')}</p></StaffShell>
  const cred = credentialOf(s, f.id)
  const isRevoked = (cred ? statusResult(cred) : f.status) === 'REVOKED'
  const staff = s.practitioners.filter((p) => p.facilityIds.includes(f.id))
  const details: [string, React.ReactNode][] = [
    ['Facility code', <span className="font-mono">{f.code}</span>],
    ...(!isRevoked ? [['Licence expiry', fmtDate(f.licenceExpiry)] as [string, React.ReactNode]] : []),
    ['GPS location', <span className="font-mono">{f.lat.toFixed(3)}, {f.lng.toFixed(3)}</span>],
    ['Practitioners', staff.length],
  ]
  return (
    <StaffShell path={path} title={tr('Facility profile')} actions={<a href={href('/staff/facilities')} className="text-[13px] font-semibold text-[var(--fg-159F98)]">{tr('Registry')}</a>}>
      <div className="grid gap-5 xl:grid-cols-[1fr_1.25fr]">
        <div className="grid content-start gap-5">
          <Card>
            {f.photo && <img src={f.photo} alt={tr('Photograph of {name}', { name: f.name })} className="h-48 w-full rounded-t-[14px] object-cover" />}
            <div className="p-6"><CatTag t={f.category} /><h2 className="mt-2 font-[Lexend] text-[24px] font-extrabold leading-tight tracking-[-0.5px]">{f.name}</h2><p className="text-[14px] text-[var(--fg-5D7380)]">{tr(f.ownership)}{f.level ? ` · ${tr('Level {n}', { n: f.level })}` : ''} · {f.county} {tr('County')}</p></div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-[var(--bd-EDF2F1)] p-6 text-[13.5px]">
              {details.map(([k, v], i) => <div key={i}><dt className="text-[12px] font-semibold text-[var(--fg-7C909B)]">{tr(k)}</dt><dd className="mt-0.5 font-semibold">{v}</dd></div>)}
            </dl>
            <div className="px-6 pb-6"><MapView points={[{ lat: f.lat, lng: f.lng, color: '#0B2545', radius: 9, label: f.name }]} className="h-[220px]" fitTo="points" /></div>
          </Card>
          <Card title={tr('Practitioners at this facility')}>
            <ul>{staff.map((p) => <li key={p.id}><a href={href(`/staff/practitioners/${p.id}`)} className="flex items-center gap-3 border-b border-[var(--bd-EDF2F1)] px-5 py-3 last:border-0 hover:bg-[var(--bg-F7FAF9)]"><Avatar src={p.photo} name={p.name} size={34} /><span className="flex-1 text-[13.5px] font-semibold">{p.name}</span><CatTag t={p.category} /></a></li>)}{staff.length === 0 && <li className="px-5 py-4 text-[13px] text-[var(--fg-7C909B)]">{tr('None recorded.')}</li>}</ul>
          </Card>
        </div>
        {cred && <CredentialPanel cred={cred} user={user} />}
      </div>
    </StaffShell>
  )
}
