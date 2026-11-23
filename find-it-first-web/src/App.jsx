import { useCallback, useEffect, useMemo, useState } from 'react'
import ItemCard from './components/ItemCard.jsx'
import { api } from './api.js'
import { categories } from './data/items.js'
import { confirm, idToken, login, logout, register } from './auth.js'
import { uploadPhoto } from './uploadPhoto.js'

const categoryOptions = ['ALL', ...categories]
const activityTabs = ['ALL', 'REPORTS', 'CLAIMS']

function SiteHeader({
  isAuthenticated,
  menuOpen,
  onHome,
  onMenuToggle,
  onNavigate,
  onReport,
  onSignIn,
  onSignOut,
}) {
  return (
    <header className="site-header">
      <button className="wordmark" type="button" onClick={onHome}>
        FIND IT FIRST
      </button>
      <button
        className="menu-toggle"
        type="button"
        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={menuOpen}
        onClick={onMenuToggle}
      >
        <span />
        <span />
      </button>
      {menuOpen ? (
        <nav className="menu-panel" aria-label="Main navigation">
          <button type="button" onClick={() => onNavigate('browse', 'FOUND')}>
            BROWSE FOUND ITEMS
          </button>
          <button type="button" onClick={() => onNavigate('browse', 'LOST')}>
            BROWSE LOST ITEMS
          </button>
          <button type="button" onClick={() => onReport('FOUND')}>
            REPORT A FOUND ITEM
          </button>
          <button type="button" onClick={() => onReport('LOST')}>
            REPORT A LOST ITEM
          </button>
          <button type="button" onClick={() => onNavigate('activity')}>
            MY ACTIVITY
          </button>
          {isAuthenticated ? (
            <button type="button" onClick={onSignOut}>
              SIGN OUT
            </button>
          ) : (
            <button type="button" onClick={onSignIn}>
              SIGN IN
            </button>
          )}
        </nav>
      ) : null}
    </header>
  )
}

function ScreenTitle({ children, description }) {
  return (
    <div className="screen-title">
      <h1 className="display-heading">{children}</h1>
      {description ? <p className="screen-title__description">{description}</p> : null}
    </div>
  )
}

function PhotoGlyph() {
  return (
    <svg
      aria-hidden="true"
      className="photo-glyph"
      viewBox="0 0 48 40"
      fill="none"
    >
      <path d="M4 12h9l4-6h14l4 6h9v23H4V12Z" stroke="currentColor" strokeWidth="3" />
      <circle cx="24" cy="23" r="7" stroke="currentColor" strokeWidth="3" />
    </svg>
  )
}

function normalizeItem(item) {
  const isFoundCard = item.type === 'FOUND' && item.category === 'CARDS'
  return {
    ...item,
    itemId: String(item.itemId ?? item.id ?? ''),
    location: item.place ?? item.location ?? '',
    time: item.createdAt
      ? new Date(item.createdAt).toLocaleDateString()
      : item.time ?? '',
    photoUrl: isFoundCard ? null : item.photoUrl ?? null,
    description: isFoundCard ? '' : item.description ?? '',
    secretQuestion: item.secretQuestion ?? '',
    status: isFoundCard ? 'RETURNED' : item.status,
    claims: Array.isArray(item.claims) ? item.claims : [],
  }
}

function extractItems(data) {
  const items = Array.isArray(data) ? data : data?.items
  if (!Array.isArray(items)) {
    throw new Error('The items service returned an unexpected response.')
  }
  return items.map(normalizeItem)
}

function extractItem(data) {
  const item = data?.item ?? data
  if (!item || typeof item !== 'object') {
    throw new Error('The item service returned an unexpected response.')
  }
  return normalizeItem(item)
}

function sortNewest(items) {
  return [...items].sort((a, b) => {
    const dateA = Date.parse(a.createdAt ?? '') || 0
    const dateB = Date.parse(b.createdAt ?? '') || 0
    return dateB - dateA
  })
}

function StatusTag({ status, type }) {
  const label =
    status === 'OPEN'
      ? type === 'LOST'
        ? 'LOST'
        : 'FOUND'
      : status === 'RESERVED'
        ? 'RESERVED'
        : status
  const style =
    label === 'FOUND' || label === 'LOST'
      ? 'status-tag--filled'
      : label === 'RETURNED'
        ? 'status-tag--returned'
        : 'status-tag--outlined'

  return (
    <span aria-label={`Status: ${label}`} className={`status-tag ${style}`}>
      {label}
    </span>
  )
}

function DetailList({ item }) {
  return (
    <dl className="detail-list">
      <div>
        <dt>LOCATION</dt>
        <dd>{item.location}</dd>
      </div>
      <div>
        <dt>DATE</dt>
        <dd>{item.time || 'Date unavailable'}</dd>
      </div>
      <div>
        <dt>STATUS</dt>
        <dd>
          <StatusTag status={item.status} type={item.type} />
        </dd>
      </div>
    </dl>
  )
}

function LoadingState({ label = 'LOADING...' }) {
  return (
    <p className="load-state" role="status">
      {label}
    </p>
  )
}

function ErrorState({ error, onRetry }) {
  return (
    <div className="empty-state error-state" role="alert">
      <h2>COULD NOT LOAD</h2>
      <p>{error}</p>
      <button className="button button--outline" type="button" onClick={onRetry}>
        TRY AGAIN
      </button>
    </div>
  )
}

function App() {
  const [screen, setScreen] = useState('home')
  const [menuOpen, setMenuOpen] = useState(false)
  const [type, setType] = useState('FOUND')
  const [category, setCategory] = useState('ALL')
  const [search, setSearch] = useState('')
  const [selectedItem, setSelectedItem] = useState(null)
  const [homeItems, setHomeItems] = useState([])
  const [browseItems, setBrowseItems] = useState([])
  const [myItems, setMyItems] = useState([])
  const [myClaims, setMyClaims] = useState([])
  const [activityTab, setActivityTab] = useState('ALL')
  const [reportType, setReportType] = useState('FOUND')
  const [reportStep, setReportStep] = useState(1)
  const [reportCategory, setReportCategory] = useState('')
  const [reportPhoto, setReportPhoto] = useState(null)
  const [reportTitle, setReportTitle] = useState('')
  const [reportLocation, setReportLocation] = useState('')
  const [reportDescription, setReportDescription] = useState('')
  const [reportQuestion, setReportQuestion] = useState('')
  const [claimAnswer, setClaimAnswer] = useState('')
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [loadState, setLoadState] = useState({ loading: false, error: '' })
  const [refreshKey, setRefreshKey] = useState(0)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [authReady, setAuthReady] = useState(false)
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [confirmationCode, setConfirmationCode] = useState('')
  const [authError, setAuthError] = useState('')
  const [authNotice, setAuthNotice] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [pendingAuthAction, setPendingAuthAction] = useState(null)

  const isMaskedCard =
    selectedItem?.type === 'FOUND' && selectedItem?.category === 'CARDS'

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase()
    return browseItems.filter((item) =>
      !query
        ? true
        : `${item.title ?? ''} ${item.location} ${item.description ?? ''}`
            .toLowerCase()
            .includes(query),
    )
  }, [browseItems, search])

  const filteredMyItems = useMemo(
    () =>
      myItems.filter(
        (item) =>
          activityTab === 'ALL' ||
          (activityTab === 'REPORTS' && item.kind !== 'claim'),
      ),
    [activityTab, myItems],
  )

  const filteredMyClaims = useMemo(
    () =>
      activityTab === 'ALL' || activityTab === 'CLAIMS' ? myClaims : [],
    [activityTab, myClaims],
  )

  const beginReport = useCallback((nextType) => {
    setReportType(nextType)
    setReportStep(1)
    setReportCategory('')
    setReportPhoto(null)
    setReportTitle('')
    setReportLocation('')
    setReportDescription('')
    setReportQuestion('')
    setActionError('')
    setNotice('')
    setMenuOpen(false)
    setScreen('report')
    window.scrollTo(0, 0)
  }, [])

  const goToSignIn = useCallback((action, message = '') => {
    setPendingAuthAction(action)
    setAuthError(message)
    setAuthNotice('')
    setMenuOpen(false)
    setScreen('signin')
    window.scrollTo(0, 0)
  }, [])

  const requestReport = useCallback(
    (nextType) => {
      if (!isAuthenticated) {
        goToSignIn({ type: 'report', reportType: nextType })
        return
      }
      beginReport(nextType)
    },
    [beginReport, goToSignIn, isAuthenticated],
  )

  const requestActivity = useCallback(() => {
    if (!isAuthenticated) {
      goToSignIn({ type: 'activity' })
      return
    }
    setScreen('activity')
    setMenuOpen(false)
    setNotice('')
    window.scrollTo(0, 0)
  }, [goToSignIn, isAuthenticated])

  const navigate = useCallback(
    (nextScreen, nextType = type) => {
      if (nextScreen === 'activity') {
        requestActivity()
        return
      }
      setScreen(nextScreen)
      setMenuOpen(false)
      setNotice('')
      setActionError('')
      if (nextScreen === 'browse') {
        setType(nextType)
        setCategory('ALL')
      }
      window.scrollTo(0, 0)
    },
    [requestActivity, type],
  )

  useEffect(() => {
    let cancelled = false
    idToken()
      .then((token) => {
        if (!cancelled) setIsAuthenticated(Boolean(token))
      })
      .catch(() => {
        if (!cancelled) setIsAuthenticated(false)
      })
      .finally(() => {
        if (!cancelled) setAuthReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function loadScreen() {
      if (!['home', 'browse', 'detail', 'activity'].includes(screen)) return
      if (screen === 'activity' && !isAuthenticated) {
        if (authReady) goToSignIn({ type: 'activity' })
        return
      }

      setLoadState({ loading: true, error: '' })
      try {
        if (screen === 'home') {
          const items = sortNewest(extractItems(await api('/items?type=FOUND')))
          if (!cancelled) setHomeItems(items.slice(0, 4))
        } else if (screen === 'browse') {
          const params = new URLSearchParams({ type })
          if (category !== 'ALL') params.set('category', category)
          const items = extractItems(await api(`/items?${params.toString()}`))
          if (!cancelled) setBrowseItems(items)
        } else if (screen === 'detail' && selectedItem?.itemId) {
          const item = extractItem(
            await api(`/items/${encodeURIComponent(selectedItem.itemId)}`),
          )
          if (!cancelled) setSelectedItem(item)
        } else if (screen === 'activity') {
          const data = await api('/me', { auth: true })
          if (!Array.isArray(data?.myItems) || !Array.isArray(data?.myClaims)) {
            throw new Error('Your activity service returned an unexpected response.')
          }
          if (!cancelled) {
            setMyItems(data.myItems.map(normalizeItem))
            setMyClaims(data.myClaims)
          }
        }
        if (!cancelled) setLoadState({ loading: false, error: '' })
      } catch (error) {
        if (cancelled) return
        if (error.status === 401 && screen === 'activity') {
          setIsAuthenticated(false)
          goToSignIn(
            { type: 'activity' },
            'Your session has expired. Please sign in again.',
          )
          return
        }
        setLoadState({
          loading: false,
          error: error instanceof Error ? error.message : 'Something went wrong.',
        })
      }
    }

    loadScreen()
    return () => {
      cancelled = true
    }
  }, [
    authReady,
    category,
    goToSignIn,
    isAuthenticated,
    refreshKey,
    screen,
    selectedItem?.itemId,
    type,
  ])

  function openItem(item) {
    setSelectedItem(normalizeItem(item))
    setScreen('detail')
    setActionError('')
    window.scrollTo(0, 0)
  }

  function continueAfterSignIn() {
    const action = pendingAuthAction
    setPendingAuthAction(null)
    setAuthError('')
    setAuthNotice('')
    if (action?.type === 'report') beginReport(action.reportType)
    else if (action?.type === 'claim') {
      setScreen('claim')
      window.scrollTo(0, 0)
    } else if (action?.type === 'activity') {
      setScreen('activity')
      window.scrollTo(0, 0)
    } else if (action?.type === 'resume') {
      setScreen(action.screen)
      window.scrollTo(0, 0)
    } else {
      setScreen('home')
    }
  }

  async function handleRegister(event) {
    event.preventDefault()
    setAuthLoading(true)
    setAuthError('')
    setAuthNotice('')
    try {
      await register(authEmail.trim(), authPassword)
      setConfirmationCode('')
      setScreen('confirm')
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Sign-up failed.')
    } finally {
      setAuthLoading(false)
    }
  }

  async function handleConfirm(event) {
    event.preventDefault()
    setAuthLoading(true)
    setAuthError('')
    try {
      await confirm(authEmail.trim(), confirmationCode)
      setScreen('signin')
      setAuthNotice('Your email is confirmed. Sign in to continue.')
      setAuthPassword('')
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Code confirmation failed.')
    } finally {
      setAuthLoading(false)
    }
  }

  async function handleLogin(event) {
    event.preventDefault()
    setAuthLoading(true)
    setAuthError('')
    try {
      const result = await login(authEmail.trim(), authPassword)
      if (!result.isSignedIn) {
        throw new Error('This account needs another verification step. Contact your administrator.')
      }
      await idToken()
      setIsAuthenticated(true)
      setAuthPassword('')
      continueAfterSignIn()
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Sign-in failed.')
    } finally {
      setAuthLoading(false)
    }
  }

  async function handleSignOut() {
    try {
      await logout()
      setIsAuthenticated(false)
      setPendingAuthAction(null)
      setMenuOpen(false)
      setScreen('home')
      setNotice('You are signed out.')
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Sign-out failed.')
    }
  }

  function requestClaim() {
    if (!isAuthenticated) {
      goToSignIn({ type: 'claim' })
      return
    }
    setClaimAnswer('')
    setActionError('')
    setScreen('claim')
    window.scrollTo(0, 0)
  }

  async function submitClaim(event) {
    event.preventDefault()
    if (!selectedItem?.itemId) return
    setIsSubmitting(true)
    setActionError('')
    try {
      await api(`/items/${encodeURIComponent(selectedItem.itemId)}/claims`, {
        method: 'POST',
        body: { answer: claimAnswer.trim() },
        auth: true,
      })
      setNotice('Your claim was submitted.')
      setActivityTab('ALL')
      setScreen('activity')
      window.scrollTo(0, 0)
    } catch (error) {
      if (error.status === 401) {
        setIsAuthenticated(false)
        goToSignIn(
          { type: 'resume', screen: 'claim' },
          'Your session has expired. Please sign in again.',
        )
      } else {
        const message = error instanceof Error ? error.message : 'Your claim could not be submitted.'
        setActionError(
          /already claimed/i.test(message)
            ? 'This item has already been claimed.'
            : message,
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  async function submitReport(event) {
    event.preventDefault()
    if (reportType === 'FOUND' && !reportQuestion.trim()) {
      setActionError('Add a question only the owner could answer.')
      return
    }
    if (reportCategory === 'CARDS' && reportPhoto) {
      setActionError('Photos are not accepted for card items.')
      return
    }

    setIsSubmitting(true)
    setActionError('')
    try {
      const photoKey =
        reportPhoto && reportCategory !== 'CARDS'
          ? await uploadPhoto(reportPhoto)
          : undefined
      const body = {
        type: reportType,
        category: reportCategory,
        title: reportTitle.trim(),
        place: reportLocation.trim(),
        description: reportDescription.trim(),
        ...(photoKey ? { photoKey } : {}),
        ...(reportType === 'FOUND'
          ? { secretQuestion: reportQuestion.trim() }
          : {}),
      }
      await api('/items', { method: 'POST', body, auth: true })
      setNotice('Your item was reported.')
      setScreen('home')
      setRefreshKey((key) => key + 1)
      window.scrollTo(0, 0)
    } catch (error) {
      if (error.status === 401) {
        setIsAuthenticated(false)
        goToSignIn(
          { type: 'resume', screen: 'report' },
          'Your session has expired. Please sign in again.',
        )
      } else {
        setActionError(error instanceof Error ? error.message : 'Your item could not be reported.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  async function decideClaim(claimId, decision) {
    if (!claimId) {
      setActionError('This claim has no claim ID and cannot be updated.')
      return
    }
    setIsSubmitting(true)
    setActionError('')
    try {
      await api(`/claims/${encodeURIComponent(claimId)}/decision`, {
        method: 'POST',
        body: { decision },
        auth: true,
      })
      setRefreshKey((key) => key + 1)
    } catch (error) {
      if (error.status === 401) {
        setIsAuthenticated(false)
        goToSignIn(
          { type: 'activity' },
          'Your session has expired. Please sign in again.',
        )
      } else {
        setActionError(error instanceof Error ? error.message : 'The claim decision failed.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  async function markReturned(itemId) {
    setIsSubmitting(true)
    setActionError('')
    try {
      await api(`/items/${encodeURIComponent(itemId)}/returned`, {
        method: 'POST',
        auth: true,
      })
      setRefreshKey((key) => key + 1)
    } catch (error) {
      if (error.status === 401) {
        setIsAuthenticated(false)
        goToSignIn(
          { type: 'activity' },
          'Your session has expired. Please sign in again.',
        )
      } else {
        setActionError(error instanceof Error ? error.message : 'The item could not be marked returned.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const retryLoad = () => setRefreshKey((key) => key + 1)

  return (
    <div className="site-shell">
      <SiteHeader
        isAuthenticated={isAuthenticated}
        menuOpen={menuOpen}
        onHome={() => navigate('home')}
        onMenuToggle={() => setMenuOpen((open) => !open)}
        onNavigate={navigate}
        onReport={requestReport}
        onSignIn={() => goToSignIn(null)}
        onSignOut={handleSignOut}
      />

      <main className="page-content">
        {screen === 'home' ? (
          <section className="home-screen" aria-labelledby="home-title">
            <h1 className="display-heading home-title" id="home-title">
              <span>LOST IT?</span>
              <span>FOUND IT?</span>
            </h1>
            <div className="home-actions">
              <button
                className="button button--solid home-action"
                type="button"
                onClick={() => requestReport('LOST')}
              >
                I LOST
              </button>
              <button
                className="button button--outline home-action"
                type="button"
                onClick={() => requestReport('FOUND')}
              >
                I FOUND
              </button>
            </div>
            <label className="visually-hidden" htmlFor="home-search">
              Search items
            </label>
            <input
              className="text-input home-search"
              id="home-search"
              type="search"
              placeholder="Search items"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') navigate('browse', 'FOUND')
              }}
            />
            {notice ? <p className="notice" role="status">{notice}</p> : null}
            <section className="just-found" aria-labelledby="just-found-title">
              <div className="section-heading">
                <h2 id="just-found-title">JUST FOUND</h2>
                <button
                  className="text-link"
                  type="button"
                  onClick={() => navigate('browse', 'FOUND')}
                >
                  VIEW ALL
                </button>
              </div>
              {loadState.loading ? <LoadingState label="LOADING FOUND ITEMS..." /> : null}
              {loadState.error ? (
                <ErrorState error={loadState.error} onRetry={retryLoad} />
              ) : null}
              {!loadState.loading && !loadState.error && homeItems.length ? (
                <div className="quick-items">
                  {homeItems.slice(0, 4).map((item) => (
                    <ItemCard item={item} key={item.itemId} onSelect={openItem} />
                  ))}
                </div>
              ) : null}
              {!loadState.loading && !loadState.error && !homeItems.length ? (
                <div className="empty-state" role="status">
                  <h2>NO FOUND ITEMS YET</h2>
                  <p>Check back later for new items.</p>
                </div>
              ) : null}
            </section>
          </section>
        ) : null}

        {screen === 'browse' ? (
          <section className="browse-screen" aria-labelledby="browse-title">
            <ScreenTitle><span id="browse-title">BROWSE</span></ScreenTitle>
            <label className="visually-hidden" htmlFor="browse-search">
              Search by item, place, or description
            </label>
            <input
              className="text-input browse-search"
              id="browse-search"
              type="search"
              placeholder="Search items or locations"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <div className="segmented-control" aria-label="Item type">
              {['FOUND', 'LOST'].map((itemType) => (
                <button
                  aria-pressed={type === itemType}
                  className={type === itemType ? 'is-selected' : ''}
                  key={itemType}
                  type="button"
                  onClick={() => setType(itemType)}
                >
                  {itemType}
                </button>
              ))}
            </div>
            <div className="filter-list" aria-label="Filter by category">
              {categoryOptions.map((option) => (
                <button
                  aria-pressed={category === option}
                  className={`filter-chip${category === option ? ' is-selected' : ''}`}
                  key={option}
                  type="button"
                  onClick={() => setCategory(option)}
                >
                  {option}
                </button>
              ))}
            </div>
            {loadState.loading ? <LoadingState label="LOADING ITEMS..." /> : null}
            {loadState.error ? <ErrorState error={loadState.error} onRetry={retryLoad} /> : null}
            {!loadState.loading && !loadState.error && filteredItems.length ? (
              <div className="item-grid">
                {filteredItems.map((item) => (
                  <ItemCard item={item} key={item.itemId} onSelect={openItem} />
                ))}
              </div>
            ) : null}
            {!loadState.loading && !loadState.error && !filteredItems.length ? (
              <div className="empty-state" role="status">
                <h2>NO ITEMS FOUND</h2>
                <p>Try a different search or category.</p>
              </div>
            ) : null}
          </section>
        ) : null}

        {screen === 'detail' ? (
          <section className="detail-screen" aria-labelledby="detail-title">
            <button className="back-button" type="button" onClick={() => navigate('browse')}>
              <span aria-hidden="true">←</span> BACK TO BROWSE
            </button>
            {loadState.loading ? <LoadingState label="LOADING ITEM..." /> : null}
            {loadState.error ? <ErrorState error={loadState.error} onRetry={retryLoad} /> : null}
            {!loadState.loading && !loadState.error && selectedItem ? (
              <>
                {!isMaskedCard && selectedItem.photoUrl ? (
                  <img
                    alt={selectedItem.title}
                    className="detail-image"
                    src={selectedItem.photoUrl}
                  />
                ) : isMaskedCard ? (
                  <div className="masked-note">CARD PHOTO AND DESCRIPTION HIDDEN</div>
                ) : (
                  <div className="detail-image" aria-label="No item photo provided" />
                )}
                <div className="detail-heading">
                  <p className="eyebrow">{selectedItem.type} · {selectedItem.category}</p>
                  <h1 className="display-heading" id="detail-title">
                    {selectedItem.title}
                  </h1>
                </div>
                {!isMaskedCard && selectedItem.description ? (
                  <p className="detail-description">{selectedItem.description}</p>
                ) : null}
                {actionError ? <p className="form-error" role="alert">{actionError}</p> : null}
                <DetailList item={selectedItem} />
                <div className="detail-actions">
                  {selectedItem.type === 'FOUND' ? (
                    <button
                      className="button button--solid"
                      type="button"
                      onClick={requestClaim}
                    >
                      THIS IS MINE
                    </button>
                  ) : (
                    <button
                      className="button button--solid"
                      type="button"
                      onClick={() => requestReport('FOUND')}
                    >
                      I FOUND THIS
                    </button>
                  )}
                  <button className="button button--outline" type="button" onClick={requestActivity}>
                    MY ACTIVITY
                  </button>
                </div>
              </>
            ) : null}
          </section>
        ) : null}

        {screen === 'report' ? (
          <section className="report-screen" aria-labelledby="report-title">
            <button className="back-button" type="button" onClick={() => navigate('home')}>
              <span aria-hidden="true">←</span> BACK
            </button>
            <div className="step-indicator" aria-label={`Step ${reportStep} of 3`}>
              {[1, 2, 3].map((step) => (
                <span className={step <= reportStep ? 'is-current' : ''} key={step} />
              ))}
            </div>
            <p className="eyebrow">STEP {reportStep} OF 3 · {reportType} ITEM</p>

            {reportStep === 1 ? (
              <div className="report-step">
                <ScreenTitle description="Add a photo first, or continue without one if this is a card.">
                  <span id="report-title">{reportType === 'FOUND' ? 'SNAP IT.' : 'ADD A PHOTO.'}</span>
                </ScreenTitle>
                <div className="photo-picker">
                  <input
                    accept="image/*"
                    capture="environment"
                    id="report-photo"
                    type="file"
                    onChange={(event) => setReportPhoto(event.target.files?.[0] ?? null)}
                  />
                  <label className="photo-picker__label" htmlFor="report-photo">
                    <PhotoGlyph />
                    <span>{reportPhoto?.name ?? 'TAKE PHOTO OR CHOOSE FROM GALLERY'}</span>
                  </label>
                </div>
                <p className="field-note">
                  Card photos are not accepted. You can continue without a photo.
                </p>
                <div className="report-step__actions">
                  <button className="button button--outline" type="button" onClick={() => navigate('home')}>
                    CANCEL
                  </button>
                  <button className="button button--solid" type="button" onClick={() => setReportStep(2)}>
                    CONTINUE
                  </button>
                </div>
              </div>
            ) : null}

            {reportStep === 2 ? (
              <div className="report-step">
                <ScreenTitle description="Choose the item category. Card reports never include a photo.">
                  <span id="report-title">WHAT IS IT?</span>
                </ScreenTitle>
                <div className="category-options" aria-label="Choose a category">
                  {categories.map((option) => (
                    <button
                      aria-pressed={reportCategory === option}
                      className={`category-option${reportCategory === option ? ' is-selected' : ''}`}
                      key={option}
                      type="button"
                      onClick={() => {
                        setReportCategory(option)
                        if (option === 'CARDS') setReportPhoto(null)
                      }}
                    >
                      {option}
                    </button>
                  ))}
                </div>
                {!reportCategory ? <p className="field-note">Choose a category to continue.</p> : null}
                {reportType === 'FOUND' &&
                reportCategory &&
                reportCategory !== 'CARDS' &&
                !reportPhoto ? (
                  <p className="field-note">
                    Found-item reports need a photo. Go back to add one.
                  </p>
                ) : null}
                <div className="report-step__actions">
                  <button className="button button--outline" type="button" onClick={() => setReportStep(1)}>
                    BACK
                  </button>
                  <button
                    className="button button--solid"
                    disabled={
                      !reportCategory ||
                      (reportType === 'FOUND' &&
                        reportCategory !== 'CARDS' &&
                        !reportPhoto)
                    }
                    type="button"
                    onClick={() => setReportStep(3)}
                  >
                    CONTINUE
                  </button>
                </div>
              </div>
            ) : null}

            {reportStep === 3 ? (
              <form className="report-step report-form" onSubmit={submitReport}>
                <ScreenTitle description="Add details to help with the handover. Never include phone or ID numbers.">
                  <span id="report-title">{reportType === 'FOUND' ? 'WHERE IS IT?' : 'I LOST SOMETHING.'}</span>
                </ScreenTitle>
                <div className="form-field">
                  <label htmlFor="report-item-name">WHAT IS IT?</label>
                  <input
                    autoComplete="off"
                    className="text-input"
                    id="report-item-name"
                    required
                    value={reportTitle}
                    onChange={(event) => setReportTitle(event.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="report-location">WHERE?</label>
                  <input
                    autoComplete="off"
                    className="text-input"
                    id="report-location"
                    required
                    value={reportLocation}
                    onChange={(event) => setReportLocation(event.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="report-description">DESCRIPTION</label>
                  <textarea
                    className="text-input text-area"
                    id="report-description"
                    value={reportDescription}
                    onChange={(event) => setReportDescription(event.target.value)}
                  />
                </div>
                {reportType === 'FOUND' ? (
                  <div className="form-field">
                    <label htmlFor="report-question">A QUESTION ONLY THE OWNER COULD ANSWER</label>
                    <textarea
                      className="text-input text-area"
                      id="report-question"
                      maxLength={120}
                      placeholder="Do not ask for card, phone, or ID numbers"
                      required
                      value={reportQuestion}
                      onChange={(event) => setReportQuestion(event.target.value)}
                    />
                    <p className="field-note">{reportQuestion.length}/120 characters</p>
                  </div>
                ) : null}
                {actionError ? <p className="form-error" role="alert">{actionError}</p> : null}
                <div className="report-step__actions">
                  <button className="button button--outline" type="button" onClick={() => setReportStep(2)}>
                    BACK
                  </button>
                  <button className="button button--solid" disabled={isSubmitting} type="submit">
                    {isSubmitting ? 'UPLOADING AND SAVING...' : 'SUBMIT REPORT'}
                  </button>
                </div>
                {isSubmitting ? <LoadingState label="COMPRESSING AND UPLOADING PHOTO..." /> : null}
              </form>
            ) : null}
          </section>
        ) : null}

        {screen === 'claim' ? (
          <section className="claim-screen" aria-labelledby="claim-title">
            <button className="back-button" type="button" onClick={() => navigate('detail')}>
              <span aria-hidden="true">←</span> BACK
            </button>
            <ScreenTitle description="Answer the finder’s private question to claim this item.">
              <span id="claim-title">PROVE IT’S YOURS.</span>
            </ScreenTitle>
            {!selectedItem?.secretQuestion ? (
              <div className="empty-state" role="alert">
                <h2>CLAIM QUESTION UNAVAILABLE</h2>
                <p>The finder has not provided a question for this item.</p>
              </div>
            ) : (
              <>
                <div className="claim-item">
                  {!isMaskedCard && selectedItem.photoUrl ? (
                    <img alt={selectedItem.title} className="claim-item__image" src={selectedItem.photoUrl} />
                  ) : !isMaskedCard ? (
                    <div className="claim-item__image" aria-label="No item photo provided" />
                  ) : null}
                  <div>
                    <h2>{selectedItem.title}</h2>
                    <p>{selectedItem.location}</p>
                  </div>
                </div>
                <form className="claim-form" onSubmit={submitClaim}>
                  <p className="claim-question-label">FINDER’S QUESTION</p>
                  <p className="claim-question">{selectedItem.secretQuestion}</p>
                  <label htmlFor="claim-answer">YOUR ANSWER</label>
                  <textarea
                    autoComplete="off"
                    className="text-input text-area"
                    id="claim-answer"
                    placeholder="Your answer"
                    required
                    value={claimAnswer}
                    onChange={(event) => setClaimAnswer(event.target.value)}
                  />
                  {actionError ? <p className="form-error" role="alert">{actionError}</p> : null}
                  <button className="button button--solid" disabled={isSubmitting} type="submit">
                    {isSubmitting ? 'SUBMITTING...' : 'SUBMIT CLAIM'}
                  </button>
                </form>
              </>
            )}
          </section>
        ) : null}

        {screen === 'activity' ? (
          <section className="activity-screen" aria-labelledby="activity-title">
            <ScreenTitle><span id="activity-title">MY ACTIVITY</span></ScreenTitle>
            {notice ? <p className="notice" role="status">{notice}</p> : null}
            {actionError ? <p className="form-error" role="alert">{actionError}</p> : null}
            <div className="filter-list activity-tabs" aria-label="Filter activity">
              {activityTabs.map((tab) => (
                <button
                  aria-pressed={activityTab === tab}
                  className={`filter-chip${activityTab === tab ? ' is-selected' : ''}`}
                  key={tab}
                  type="button"
                  onClick={() => setActivityTab(tab)}
                >
                  {tab}
                </button>
              ))}
            </div>
            {loadState.loading ? <LoadingState label="LOADING YOUR ACTIVITY..." /> : null}
            {loadState.error ? <ErrorState error={loadState.error} onRetry={retryLoad} /> : null}
            {!loadState.loading && !loadState.error && !filteredMyItems.length && !filteredMyClaims.length ? (
              <div className="empty-state" role="status">
                <h2>NOTHING HERE YET</h2>
                <p>Your reports and claims will show up here.</p>
              </div>
            ) : null}
            {!loadState.loading && !loadState.error && filteredMyItems.length ? (
              <section className="activity-group" aria-labelledby="my-reports-title">
                <h2 className="activity-group__title" id="my-reports-title">MY REPORTS</h2>
                <ul className="activity-list">
                  {filteredMyItems.map((item) => (
                    <li className="activity-row" key={item.itemId}>
                      {item.category !== 'CARDS' && item.photoUrl ? (
                        <img alt="" className="activity-row__image" src={item.photoUrl} />
                      ) : (
                        <div className="activity-row__image" aria-hidden="true" />
                      )}
                      <div className="activity-row__content">
                        <h2>{item.title}</h2>
                        <p>{item.type === 'FOUND' ? 'I found this' : 'I lost this'}</p>
                        <StatusTag status={item.status} type={item.type} />
                        {item.type === 'FOUND'
                          ? item.claims.map((claim) => (
                              <div className="claim-review" key={claim.claimId ?? claim.id}>
                                <p className="claim-review__answer">{claim.answer}</p>
                                <StatusTag status={claim.status} />
                                {claim.status === 'PENDING' ? (
                                  <div className="claim-review__actions">
                                    <button
                                      className="button button--solid"
                                      disabled={isSubmitting}
                                      type="button"
                                      onClick={() => decideClaim(claim.claimId ?? claim.id, 'APPROVE')}
                                    >
                                      APPROVE
                                    </button>
                                    <button
                                      className="button button--outline"
                                      disabled={isSubmitting}
                                      type="button"
                                      onClick={() => decideClaim(claim.claimId ?? claim.id, 'REJECT')}
                                    >
                                      REJECT
                                    </button>
                                  </div>
                                ) : null}
                                {claim.status === 'APPROVED' && claim.claimantEmail ? (
                                  <p className="contact-details">
                                    {claim.claimantEmail}
                                    <br />
                                    Hand over at the Security office
                                  </p>
                                ) : null}
                              </div>
                            ))
                          : null}
                        {item.status !== 'RETURNED' ? (
                          <button
                            className="button button--outline activity-return"
                            disabled={isSubmitting}
                            type="button"
                            onClick={() => markReturned(item.itemId)}
                          >
                            MARK AS RETURNED
                          </button>
                        ) : null}
                      </div>
                      <div className="activity-row__meta">
                        <span>{item.location}</span>
                        <time>{item.time}</time>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            {!loadState.loading && !loadState.error && filteredMyClaims.length ? (
              <section className="activity-group" aria-labelledby="my-claims-title">
                <h2 className="activity-group__title" id="my-claims-title">MY CLAIMS</h2>
                <ul className="activity-list">
                  {filteredMyClaims.map((claim) => {
                    const claimStatus = claim.status ?? 'PENDING'
                    const cardItem = normalizeItem(claim.item ?? claim)
                    return (
                      <li className="activity-row" key={claim.claimId ?? claim.id}>
                        <div className="activity-row__image" aria-hidden="true" />
                        <div className="activity-row__content">
                          <h2>{cardItem.title || 'Claimed item'}</h2>
                          <p>{cardItem.location}</p>
                          <StatusTag status={claimStatus} />
                          {claimStatus === 'APPROVED' && claim.finderEmail ? (
                            <p className="contact-details">
                              {claim.finderEmail}
                              <br />
                              Hand over at the Security office
                            </p>
                          ) : null}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ) : null}
            <div className="activity-actions">
              <button className="button button--outline" type="button" onClick={() => requestReport('LOST')}>
                REPORT LOST ITEM
              </button>
              <button className="button button--solid" type="button" onClick={() => requestReport('FOUND')}>
                REPORT FOUND ITEM
              </button>
            </div>
          </section>
        ) : null}

        {['signin', 'signup', 'confirm'].includes(screen) ? (
          <section className="auth-screen" aria-labelledby="auth-title">
            <button
              className="back-button"
              type="button"
              onClick={() => {
                setScreen('home')
                setPendingAuthAction(null)
                setAuthError('')
              }}
            >
              <span aria-hidden="true">←</span> BACK TO BROWSE
            </button>
            <ScreenTitle>
              <span id="auth-title">
                {screen === 'signup'
                  ? 'SIGN UP'
                  : screen === 'confirm'
                    ? 'ENTER CODE'
                    : 'SIGN IN'}
              </span>
            </ScreenTitle>
            {authNotice ? <p className="notice" role="status">{authNotice}</p> : null}
            {authError ? <p className="form-error" role="alert">{authError}</p> : null}
            {screen === 'signup' ? (
              <form className="auth-form" onSubmit={handleRegister}>
                <div className="form-field">
                  <label htmlFor="auth-email">UNIVERSITY EMAIL</label>
                  <input
                    autoComplete="email"
                    className="text-input"
                    id="auth-email"
                    required
                    type="email"
                    value={authEmail}
                    onChange={(event) => setAuthEmail(event.target.value)}
                  />
                  <p className="field-note">Only university email addresses work.</p>
                </div>
                <div className="form-field">
                  <label htmlFor="auth-password">PASSWORD</label>
                  <input
                    autoComplete="new-password"
                    className="text-input"
                    id="auth-password"
                    minLength={8}
                    required
                    type="password"
                    value={authPassword}
                    onChange={(event) => setAuthPassword(event.target.value)}
                  />
                </div>
                <button className="button button--solid" disabled={authLoading} type="submit">
                  {authLoading ? 'CREATING ACCOUNT...' : 'CREATE ACCOUNT'}
                </button>
                <button className="text-link" type="button" onClick={() => setScreen('signin')}>
                  ALREADY HAVE AN ACCOUNT? SIGN IN
                </button>
              </form>
            ) : null}
            {screen === 'confirm' ? (
              <form className="auth-form" onSubmit={handleConfirm}>
                <p className="field-note">Enter the 6-digit code sent to {authEmail}.</p>
                <div className="form-field">
                  <label htmlFor="confirmation-code">VERIFICATION CODE</label>
                  <input
                    autoComplete="one-time-code"
                    className="text-input"
                    id="confirmation-code"
                    inputMode="numeric"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    required
                    value={confirmationCode}
                    onChange={(event) => setConfirmationCode(event.target.value)}
                  />
                </div>
                <button className="button button--solid" disabled={authLoading} type="submit">
                  {authLoading ? 'VERIFYING...' : 'VERIFY EMAIL'}
                </button>
              </form>
            ) : null}
            {screen === 'signin' ? (
              <form className="auth-form" onSubmit={handleLogin}>
                <div className="form-field">
                  <label htmlFor="auth-email">UNIVERSITY EMAIL</label>
                  <input
                    autoComplete="email"
                    className="text-input"
                    id="auth-email"
                    required
                    type="email"
                    value={authEmail}
                    onChange={(event) => setAuthEmail(event.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="auth-password">PASSWORD</label>
                  <input
                    autoComplete="current-password"
                    className="text-input"
                    id="auth-password"
                    required
                    type="password"
                    value={authPassword}
                    onChange={(event) => setAuthPassword(event.target.value)}
                  />
                </div>
                <button className="button button--solid" disabled={authLoading} type="submit">
                  {authLoading ? 'SIGNING IN...' : 'SIGN IN'}
                </button>
                <button className="text-link" type="button" onClick={() => {
                  setAuthError('')
                  setScreen('signup')
                }}>
                  NEW HERE? CREATE AN ACCOUNT
                </button>
              </form>
            ) : null}
          </section>
        ) : null}
      </main>

      <footer className="site-footer">
        <span>FIND IT FIRST</span>
        <button type="button" onClick={() => navigate('home')}>BACK TO TOP</button>
      </footer>
    </div>
  )
}

export default App
