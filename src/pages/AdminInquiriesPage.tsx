import { useCallback, useEffect, useMemo, useState } from 'react'
import { ApiRequestError, BookingApiUnavailableError, isApiConfigured } from '../api/client'
import { getAdminInquiries, updateAdminInquiryStatus, type AdminInquiry, type InquiryStatus } from '../api/adminInquiriesApi'
import type { InquiryType } from '../api/types'
import { AdminSectionNav } from '../components/AdminSectionNav'

type InquiryTab = 'new' | 'handled'
type HandledFilter = 'all' | 'Contacted' | 'Closed'

// Test lessons are only offered for car; both MC inquiry types belong to MC.
const sections: { key: string; title: string; types: InquiryType[] }[] = [
  { key: 'car', title: 'Bil', types: ['TestLesson'] },
  { key: 'mc', title: 'MC', types: ['McTraining', 'RisktvaanMc'] },
]
const typeNames: Record<InquiryType, string> = {
  TestLesson: 'Testlektion',
  McTraining: 'MC-utbildning',
  RisktvaanMc: 'Risktvåan MC',
}
const statusNames: Record<InquiryStatus, string> = { New: 'Ny', Contacted: 'Kontaktad', Closed: 'Avslutad' }
const licenceNames: Record<string, string> = { A1: 'A1', A2: 'A2', A: 'A', unsure: 'Osäker' }
const dateTimeFormatter = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'medium', timeStyle: 'short' })

function displayDateTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Okänt datum' : dateTimeFormatter.format(date)
}

function errorText(error: unknown) {
  if (error instanceof BookingApiUnavailableError) return 'API-adressen är inte konfigurerad. Kontrollera VITE_DOTNET_API_BASE_URL.'
  if (error instanceof ApiRequestError && error.status === 401) return 'Din inloggning har gått ut. Logga in igen.'
  if (error instanceof ApiRequestError && error.status === 403) return 'Ditt konto saknar behörighet att hantera förfrågningar.'
  if (error instanceof ApiRequestError && error.status === 404) return 'Förfrågan hittades inte. Uppdatera listan.'
  return error instanceof Error ? error.message : 'Åtgärden kunde inte genomföras.'
}

function statusLine(inquiry: AdminInquiry) {
  if (inquiry.status === 'New' || !inquiry.statusUpdatedAt) return null
  const by = inquiry.statusUpdatedByName ? ` av ${inquiry.statusUpdatedByName}` : ''
  return `${statusNames[inquiry.status]}${by} ${displayDateTime(inquiry.statusUpdatedAt)}`
}

// Every status can be reached again, so the buttons only move an inquiry; nothing is deleted.
const actions: Record<InquiryStatus, { label: string; status: InquiryStatus }[]> = {
  New: [{ label: 'Markera kontaktad', status: 'Contacted' }, { label: 'Avsluta', status: 'Closed' }],
  Contacted: [{ label: 'Avsluta', status: 'Closed' }, { label: 'Flytta till nya', status: 'New' }],
  Closed: [{ label: 'Flytta till nya', status: 'New' }],
}

function InquiryCard({ inquiry, busy, onChangeStatus }: { inquiry: AdminInquiry; busy: boolean; onChangeStatus: (status: InquiryStatus) => void }) {
  const handled = statusLine(inquiry)
  const details: [string, string | null][] = [
    ['Behörighet', inquiry.type === 'TestLesson' || !inquiry.licence ? null : licenceNames[inquiry.licence] ?? inquiry.licence],
    ['Erfarenhet', inquiry.experience],
    ['Önskade tider', inquiry.preferredTimes],
    ['Meddelande', inquiry.message],
  ]

  return (
    <li className="admin-inquiry">
      <div className="admin-inquiry-top">
        <h4>{inquiry.fullName}</h4>
        <time dateTime={inquiry.createdAt}>{displayDateTime(inquiry.createdAt)}</time>
      </div>
      {inquiry.status !== 'New' && <span className={`admin-status admin-inquiry-status-${inquiry.status.toLowerCase()}`}>{statusNames[inquiry.status]}</span>}
      <p className="admin-inquiry-contact">
        <a href={`tel:${inquiry.phone.replace(/[^\d+]/g, '')}`}>{inquiry.phone}</a>
        <span aria-hidden="true"> · </span>
        <a href={`mailto:${inquiry.email}`}>{inquiry.email}</a>
      </p>
      <dl className="admin-inquiry-details">
        {details.filter(([, value]) => value).map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      {handled && <p className="admin-inquiry-handled">{handled}</p>}
      <div className="admin-session-actions">
        {actions[inquiry.status].map((action) => (
          <button key={action.status} type="button" disabled={busy} onClick={() => onChangeStatus(action.status)}>{action.label}</button>
        ))}
      </div>
    </li>
  )
}

export function AdminInquiriesPage() {
  const [inquiries, setInquiries] = useState<AdminInquiry[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [tab, setTab] = useState<InquiryTab>('new')
  const [handledFilter, setHandledFilter] = useState<HandledFilter>('all')

  // State is only set once the request settles, never synchronously inside the effect.
  const fetchInquiries = useCallback(() => getAdminInquiries()
    .then((items) => { setInquiries(items); setError(null) })
    .catch((loadError: unknown) => setError(errorText(loadError)))
    .finally(() => { setLoading(false); setRefreshing(false) }), [])

  useEffect(() => {
    void fetchInquiries()
  }, [fetchInquiries])

  function refresh() {
    setRefreshing(true)
    void fetchInquiries()
  }

  const newCount = inquiries.filter((inquiry) => inquiry.status === 'New').length
  const handledCount = inquiries.length - newCount

  const visible = useMemo(() => inquiries.filter((inquiry) => {
    if (tab === 'new') return inquiry.status === 'New'
    if (inquiry.status === 'New') return false
    return handledFilter === 'all' || inquiry.status === handledFilter
  }), [inquiries, tab, handledFilter])

  async function changeStatus(inquiry: AdminInquiry, status: InquiryStatus) {
    setActionError(null)
    setBusyId(inquiry.id)
    try {
      const updated = await updateAdminInquiryStatus(inquiry.id, status)
      setInquiries((current) => current.map((item) => (item.id === updated.id ? updated : item)))
    } catch (updateError) {
      setActionError(`${inquiry.fullName}: ${errorText(updateError)}`)
    } finally {
      setBusyId(null)
    }
  }

  const emptyWord = tab === 'new' ? 'Inga nya förfrågningar' : 'Inga hanterade ärenden'

  return <section className="admin-page">
    <header className="admin-heading">
      <p className="admin-eyebrow">PERSONALPORTAL</p>
      <h1>Administration</h1>
      <p>Förfrågningar från formulären för testlektion, MC-utbildning och Risktvåan MC.</p>
      <button className="admin-refresh" type="button" onClick={refresh} disabled={refreshing || loading}>{refreshing ? 'Hämtar…' : 'Uppdatera lista'}</button>
    </header>
    <AdminSectionNav />
    {!isApiConfigured && <p className="admin-notice" role="alert">API-adressen är inte konfigurerad. Kontrollera VITE_DOTNET_API_BASE_URL.</p>}
    {error && <div className="admin-error admin-global-error" role="alert"><p>{error}</p><button type="button" onClick={refresh}>Försök igen</button></div>}
    {actionError && <p className="admin-error" role="alert">{actionError}</p>}

    <nav className="admin-inquiry-tabs" aria-label="Förfrågningar">
      <button type="button" aria-pressed={tab === 'new'} onClick={() => setTab('new')}>Nya förfrågningar <span>{newCount}</span></button>
      <button type="button" aria-pressed={tab === 'handled'} onClick={() => setTab('handled')}>Hanterade ärenden <span>{handledCount}</span></button>
    </nav>

    {tab === 'handled' && <div className="admin-session-tabs" role="group" aria-label="Visa hanterade ärenden">
      <button type="button" aria-pressed={handledFilter === 'all'} onClick={() => setHandledFilter('all')}>Alla</button>
      <button type="button" aria-pressed={handledFilter === 'Contacted'} onClick={() => setHandledFilter('Contacted')}>Kontaktade</button>
      <button type="button" aria-pressed={handledFilter === 'Closed'} onClick={() => setHandledFilter('Closed')}>Avslutade</button>
    </div>}

    {loading ? <p className="admin-state">Hämtar förfrågningar…</p> : <div className="admin-course-grid">
      {sections.map((section) => {
        const sectionItems = visible.filter((inquiry) => section.types.includes(inquiry.type))
        return <section key={section.key} className="admin-course" aria-labelledby={`admin-inquiries-${section.key}`}>
          <div className="admin-course-heading">
            <div><p className="admin-eyebrow">{tab === 'new' ? 'NYA FÖRFRÅGNINGAR' : 'HANTERADE ÄRENDEN'}</p><h2 id={`admin-inquiries-${section.key}`}>{section.title}</h2></div>
            <span className="admin-count">{sectionItems.length} st</span>
          </div>
          {section.types.map((type) => {
            const items = sectionItems.filter((inquiry) => inquiry.type === type)
            return <div key={type} className="admin-inquiry-group">
              <h3>{typeNames[type]} <span>({items.length})</span></h3>
              {items.length === 0
                ? <p className="admin-state">{emptyWord} om {type === 'TestLesson' ? 'testlektion' : typeNames[type]}.</p>
                : <ul className="admin-inquiry-list">{items.map((inquiry) => (
                  <InquiryCard key={inquiry.id} inquiry={inquiry} busy={busyId === inquiry.id} onChangeStatus={(status) => void changeStatus(inquiry, status)} />
                ))}</ul>}
            </div>
          })}
        </section>
      })}
    </div>}
  </section>
}
