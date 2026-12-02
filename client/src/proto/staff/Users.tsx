import { useMemo, useState } from 'react'
import { KeyRound, Lock, Plus, Search, Shield, ShieldCheck, Unlock, UserCheck, UserPlus, Users as UsersIcon, UserX, X } from 'lucide-react'
import { StaffShell, useStaff } from './StaffShell'
import { createStaffUser, updateStaffUser, useStore, type User } from '../store'
import { COUNTIES } from '../lib/geo'
import { Btn, Card, Empty, Field, fmtTime, inputCls } from '../ui'
import { t as tr } from '../i18n'

function isLocked(u: User) {
  return Boolean(u.lockedUntil && new Date(u.lockedUntil) > new Date())
}

function validPassword(pw: string) {
  return pw.length >= 10 && /[A-Za-z]/.test(pw) && /[0-9]/.test(pw)
}

export default function Users({ path }: { path: string }) {
  const me = useStaff()
  const users = useStore((s) => s.users)
  const [q, setQ] = useState('')
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'ADMIN' | 'INSPECTOR'>('ALL')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'ATTENTION' | 'LOCKED' | 'DISABLED'>('ALL')

  const [createOpen, setCreateOpen] = useState(false)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'ADMIN' | 'INSPECTOR'>('INSPECTOR')
  const [county, setCounty] = useState<string>(COUNTIES[0].name)
  const [password, setPassword] = useState('')
  const [formErr, setFormErr] = useState('')
  const [busyId, setBusyId] = useState('')

  const [resetTarget, setResetTarget] = useState<User | null>(null)
  const [newPw, setNewPw] = useState('')
  const [resetErr, setResetErr] = useState('')

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false
      const locked = isLocked(u)
      if (statusFilter === 'ACTIVE' && (u.status !== 'ACTIVE' || locked)) return false
      if (statusFilter === 'ATTENTION' && u.status !== 'DISABLED' && !locked) return false
      if (statusFilter === 'LOCKED' && !locked) return false
      if (statusFilter === 'DISABLED' && u.status !== 'DISABLED') return false
      if (!term) return true
      return (
        u.name.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term) ||
        (u.county ?? '').toLowerCase().includes(term)
      )
    })
  }, [users, q, roleFilter, statusFilter])

  if (!me) return null

  const adminCount = users.filter((u) => u.role === 'ADMIN').length
  const inspectorCount = users.filter((u) => u.role === 'INSPECTOR').length
  const attentionCount = users.filter((u) => u.status === 'DISABLED' || isLocked(u)).length

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setFormErr('')
    if (fullName.trim().length < 3) {
      setFormErr(tr('Full name must be at least 3 characters.'))
      return
    }
    if (!validPassword(password)) {
      setFormErr(tr('Password must be at least 10 characters and include both letters and numbers.'))
      return
    }
    setBusyId('create')
    const ok = await createStaffUser({
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      role,
      county: role === 'ADMIN' ? null : county,
      password,
    })
    setBusyId('')
    if (ok) {
      setCreateOpen(false)
      setFullName('')
      setEmail('')
      setPassword('')
      setRole('INSPECTOR')
    }
  }

  async function handleResetPw(e: React.FormEvent) {
    e.preventDefault()
    if (!resetTarget) return
    setResetErr('')
    if (!validPassword(newPw)) {
      setResetErr(tr('Password must be at least 10 characters and include both letters and numbers.'))
      return
    }
    setBusyId(resetTarget.id)
    const ok = await updateStaffUser(resetTarget.id, { password: newPw })
    setBusyId('')
    if (ok) {
      setResetTarget(null)
      setNewPw('')
    }
  }

  return (
    <StaffShell
      path={path}
      title={tr('User accounts')}
      actions={
        <Btn kind="teal" className="px-3.5 py-1.5 text-xs" onClick={() => setCreateOpen(true)}>
          <UserPlus size={14} />
          {tr('Add staff account')}
        </Btn>
      }
    >
      {/* Summary KPIs */}
      <div className="mb-5 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            setRoleFilter('ALL')
            setStatusFilter('ALL')
          }}
          className={`rounded-[14px] border bg-[var(--surface)] p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(11,37,69,0.35)] ${
            roleFilter === 'ALL' && statusFilter === 'ALL'
              ? 'border-[var(--bd-159F98)] ring-2 ring-[var(--bd-159F98)]'
              : 'border-[var(--bd-E1E8E6)] hover:border-[var(--bd-CBD8DC)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{tr('Total accounts')}</span>
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[var(--bg-EAF1F2)] text-[var(--fg-173B57)]">
              <UsersIcon size={16} />
            </span>
          </div>
          <div className="mt-2 font-[Lexend] text-[28px] font-extrabold tracking-[-1px] tabular-nums">{users.length}</div>
          <div className="text-[12px] text-[var(--fg-7C909B)]">{tr('All staff accounts')}</div>
        </button>

        <button
          type="button"
          onClick={() => setRoleFilter(roleFilter === 'ADMIN' ? 'ALL' : 'ADMIN')}
          className={`rounded-[14px] border bg-[var(--surface)] p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(11,37,69,0.35)] ${
            roleFilter === 'ADMIN'
              ? 'border-[var(--bd-159F98)] ring-2 ring-[var(--bd-159F98)]'
              : 'border-[var(--bd-E1E8E6)] hover:border-[var(--bd-CBD8DC)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{tr('Administrators')}</span>
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]">
              <ShieldCheck size={16} />
            </span>
          </div>
          <div className="mt-2 font-[Lexend] text-[28px] font-extrabold text-[var(--fg-0E6F69)] tabular-nums">{adminCount}</div>
          <div className="text-[12px] text-[var(--fg-7C909B)]">{tr('Central governance')}</div>
        </button>

        <button
          type="button"
          onClick={() => setRoleFilter(roleFilter === 'INSPECTOR' ? 'ALL' : 'INSPECTOR')}
          className={`rounded-[14px] border bg-[var(--surface)] p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(11,37,69,0.35)] ${
            roleFilter === 'INSPECTOR'
              ? 'border-[var(--bd-159F98)] ring-2 ring-[var(--bd-159F98)]'
              : 'border-[var(--bd-E1E8E6)] hover:border-[var(--bd-CBD8DC)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{tr('County inspectors')}</span>
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[var(--bg-EAF1F2)] text-[var(--fg-173B57)]">
              <UserCheck size={16} />
            </span>
          </div>
          <div className="mt-2 font-[Lexend] text-[28px] font-extrabold tabular-nums">{inspectorCount}</div>
          <div className="text-[12px] text-[var(--fg-7C909B)]">{tr('47 counties')}</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'ATTENTION' ? 'ALL' : 'ATTENTION')}
          className={`rounded-[14px] border bg-[var(--surface)] p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(11,37,69,0.35)] ${
            statusFilter === 'ATTENTION'
              ? 'border-[var(--bd-159F98)] ring-2 ring-[var(--bd-159F98)]'
              : attentionCount > 0
                ? 'border-[var(--bd-F3DDB3)] hover:border-[var(--fg-93600F)]'
                : 'border-[var(--bd-E1E8E6)] hover:border-[var(--bd-CBD8DC)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{tr('Locked or disabled')}</span>
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)]">
              <Lock size={16} />
            </span>
          </div>
          <div className="mt-2 font-[Lexend] text-[28px] font-extrabold text-[var(--fg-93600F)] tabular-nums">{attentionCount}</div>
          <div className="text-[12px] text-[var(--fg-7C909B)]">{tr('Requires unlock or review')}</div>
        </button>
      </div>

      {/* Accounts Table Card with integrated filter bar */}
      <Card
        className="overflow-hidden"
        title={tr('{n} staff accounts', { n: filtered.length })}
        action={
          q.trim() || roleFilter !== 'ALL' || statusFilter !== 'ALL' ? (
            <button
              type="button"
              onClick={() => {
                setQ('')
                setRoleFilter('ALL')
                setStatusFilter('ALL')
              }}
              className="inline-flex items-center gap-1 rounded-[7px] px-2 py-1 text-[12px] font-semibold text-[var(--fg-159F98)] hover:bg-[var(--bg-EAF1F2)]"
            >
              <X size={13} />
              {tr('Clear')}
            </button>
          ) : undefined
        }
      >
        <div className="grid gap-2.5 border-b border-[var(--bd-EDF2F1)] p-3.5 md:grid-cols-[1fr_180px_185px]">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--fg-98AAB3)]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={tr('Search by name, email or county')}
              className={inputCls + ' py-2 pl-9 text-[13px]'}
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
            className={inputCls + ' py-2 text-[13px]'}
            aria-label={tr('Role')}
          >
            <option value="ALL">{tr('All roles')}</option>
            <option value="ADMIN">{tr('Administrator')}</option>
            <option value="INSPECTOR">{tr('Health inspector')}</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className={inputCls + ' py-2 text-[13px]'}
            aria-label={tr('Status')}
          >
            <option value="ALL">{tr('All statuses')}</option>
            <option value="ACTIVE">{tr('Active')}</option>
            <option value="ATTENTION">{tr('Locked or disabled')}</option>
            <option value="LOCKED">{tr('Locked')}</option>
            <option value="DISABLED">{tr('Disabled')}</option>
          </select>
        </div>
        {filtered.length === 0 ? (
          <Empty>{tr('No staff accounts match your filter.')}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[var(--bd-EDF2F1)] bg-[var(--bg-F7FAF9)] text-[11.5px] font-bold uppercase tracking-[0.7px] text-[var(--fg-5D7380)]">
                <tr>
                  <th className="px-5 py-3">{tr('Staff member')}</th>
                  <th className="px-4 py-3">{tr('Role')}</th>
                  <th className="px-4 py-3">{tr('Jurisdiction')}</th>
                  <th className="px-4 py-3">{tr('Status')}</th>
                  <th className="px-4 py-3">{tr('Last sign in')}</th>
                  <th className="px-5 py-3 text-right">{tr('Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--bd-EDF2F1)]">
                {filtered.map((u) => {
                  const locked = isLocked(u)
                  const isSelf = u.id === me.id
                  const busy = busyId === u.id
                  return (
                    <tr key={u.id} className="hover:bg-[var(--bg-F7FAF9)]">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-[var(--fg-173B57)]">
                          {u.name}
                          {isSelf && (
                            <span className="ml-2 rounded bg-[var(--bg-E3F5F2)] px-1.5 py-[1px] text-[10.5px] font-bold text-[var(--fg-0E6F69)]">
                              {tr('You')}
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-[12px] text-[var(--fg-7C909B)]">{u.email}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-[4px] border px-2 py-[2px] text-[11px] font-bold uppercase ${
                            u.role === 'ADMIN'
                              ? 'border-[var(--bd-173B57)] text-[var(--fg-173B57)]'
                              : 'border-[var(--bd-CBD8DC)] text-[var(--fg-3D5563)]'
                          }`}
                        >
                          {u.role === 'ADMIN' ? <Shield size={11} /> : <UserCheck size={11} />}
                          {u.role === 'ADMIN' ? tr('Administrator') : tr('Health inspector')}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-[var(--fg-3D5563)]">
                        {u.role === 'ADMIN' ? tr('All 47 counties') : u.county}
                      </td>
                      <td className="px-4 py-3.5">
                        {u.status === 'DISABLED' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-FDECE6)] px-2.5 py-[3px] text-[11.5px] font-semibold text-[var(--fg-A3340B)]">
                            <UserX size={12} />
                            {tr('Disabled')}
                          </span>
                        ) : locked ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-FDF3E1)] px-2.5 py-[3px] text-[11.5px] font-semibold text-[var(--fg-93600F)]">
                            <Lock size={12} />
                            {tr('Locked')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-E3F5F2)] px-2.5 py-[3px] text-[11.5px] font-semibold text-[var(--fg-0E6F69)]">
                            <UserCheck size={12} />
                            {tr('Active')}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-[12.5px] text-[var(--fg-5D7380)]">
                        {u.lastLogin ? fmtTime(u.lastLogin) : tr('Never')}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap justify-end gap-2">
                          {locked && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={async () => {
                                setBusyId(u.id)
                                await updateStaffUser(u.id, { unlock: true })
                                setBusyId('')
                              }}
                              className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--bd-F3DDB3)] bg-[var(--bg-FDF3E1)] px-2.5 py-1 text-[12px] font-semibold text-[var(--fg-93600F)] hover:opacity-90 disabled:opacity-50"
                            >
                              <Unlock size={13} />
                              {tr('Unlock')}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setResetTarget(u)
                              setNewPw('')
                              setResetErr('')
                            }}
                            className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--bd-CBD8DC)] bg-[var(--surface)] px-2.5 py-1 text-[12px] font-semibold text-[var(--fg-173B57)] hover:bg-[var(--bg-F2F6F7)] disabled:opacity-50"
                          >
                            <KeyRound size={13} />
                            {tr('Reset password')}
                          </button>
                          <button
                            type="button"
                            disabled={busy || isSelf}
                            title={isSelf ? tr('You cannot disable your own account') : undefined}
                            onClick={async () => {
                              setBusyId(u.id)
                              await updateStaffUser(u.id, { status: u.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' })
                              setBusyId('')
                            }}
                            className={`inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1 text-[12px] font-semibold disabled:cursor-not-allowed disabled:opacity-45 ${
                              u.status === 'ACTIVE'
                                ? 'border border-[var(--bd-F6CDBF)] bg-[var(--bg-FDECE6)] text-[var(--fg-A3340B)] hover:opacity-90'
                                : 'border border-[var(--bd-BFE7E0)] bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)] hover:opacity-90'
                            }`}
                          >
                            {u.status === 'ACTIVE' ? tr('Disable') : tr('Activate')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add Account Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-[2px]"
          onClick={() => setCreateOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-staff-title"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[460px] rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 text-[var(--fg-173B57)] shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              aria-label={tr('Close')}
              className="absolute right-4 top-4 rounded-full p-1.5 text-[var(--fg-7C909B)] hover:bg-[var(--bg-F2F6F7)]"
            >
              <X size={18} />
            </button>

            <h2 id="create-staff-title" className="font-[Lexend] text-[20px] font-extrabold">
              {tr('Add staff account')}
            </h2>
            <p className="mt-1 text-[13px] text-[var(--fg-5D7380)]">
              {tr('Create a regulatory administrator or county health inspector account.')}
            </p>

            <form onSubmit={handleCreate} className="mt-4 grid gap-3.5">
              <Field label={tr('Full name *')}>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={tr('e.g. Dr. Jane Wanjiku Mutua')}
                  className={inputCls}
                />
              </Field>
              <Field label={tr('Work email')}>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@afyahakiki.go.ke"
                  className={inputCls}
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={tr('Role')}>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as 'ADMIN' | 'INSPECTOR')}
                    className={inputCls}
                  >
                    <option value="INSPECTOR">{tr('Health inspector')}</option>
                    <option value="ADMIN">{tr('Administrator')}</option>
                  </select>
                </Field>
                {role === 'INSPECTOR' && (
                  <Field label={tr('County *')}>
                    <select value={county} onChange={(e) => setCounty(e.target.value)} className={inputCls}>
                      {COUNTIES.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                )}
              </div>
              <Field label={tr('Password')} hint={tr('At least 10 characters with letters and numbers')}>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputCls}
                />
              </Field>

              {formErr && (
                <p role="alert" className="rounded-[10px] bg-[var(--bg-FDECE6)] px-3 py-2 text-[13px] text-[var(--fg-A3340B)]">
                  {formErr}
                </p>
              )}

              <div className="mt-1 flex justify-end gap-2">
                <Btn kind="secondary" onClick={() => setCreateOpen(false)}>
                  {tr('Cancel')}
                </Btn>
                <Btn type="submit" disabled={busyId === 'create'}>
                  <Plus size={16} />
                  {tr('Create account')}
                </Btn>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-[2px]"
          onClick={() => setResetTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-pw-title"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[420px] rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 text-[var(--fg-173B57)] shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setResetTarget(null)}
              aria-label={tr('Close')}
              className="absolute right-4 top-4 rounded-full p-1.5 text-[var(--fg-7C909B)] hover:bg-[var(--bg-F2F6F7)]"
            >
              <X size={18} />
            </button>

            <h2 id="reset-pw-title" className="font-[Lexend] text-[19px] font-extrabold">
              {tr('Reset password')}
            </h2>
            <p className="mt-1 text-[13px] text-[var(--fg-5D7380)]">
              {resetTarget.name} ({resetTarget.email})
            </p>

            <form onSubmit={handleResetPw} className="mt-4 grid gap-3.5">
              <Field label={tr('New password')} hint={tr('At least 10 characters with letters and numbers')}>
                <input
                  type="password"
                  required
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className={inputCls}
                />
              </Field>

              {resetErr && (
                <p role="alert" className="rounded-[10px] bg-[var(--bg-FDECE6)] px-3 py-2 text-[13px] text-[var(--fg-A3340B)]">
                  {resetErr}
                </p>
              )}

              <div className="mt-1 flex justify-end gap-2">
                <Btn kind="secondary" onClick={() => setResetTarget(null)}>
                  {tr('Cancel')}
                </Btn>
                <Btn type="submit" disabled={busyId === resetTarget.id}>
                  <KeyRound size={15} />
                  {tr('Save password')}
                </Btn>
              </div>
            </form>
          </div>
        </div>
      )}
    </StaffShell>
  )
}
