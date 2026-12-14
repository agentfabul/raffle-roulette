import { lazy, Suspense, useCallback, useState } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import Sidebar from './components/Sidebar.jsx'
import MobileTabBar from './components/MobileTabBar.jsx'
import { Analytics } from '@vercel/analytics/react'
import ConsentBanner from './components/ConsentBanner.jsx'
import { CONSENT_KEY, useConsent } from './utils/consent.js'
import Navbar from './components/Navbar.jsx'
import ThemeDecorations from './components/ThemeDecorations.jsx'
import StorageNotice from './components/StorageNotice.jsx'
import AppEffects from './components/AppEffects.jsx'
import Loader from './components/ui/Loader.jsx'
import { useTheme } from './theme/ThemeContext.jsx'
import { useStore } from './store/StoreContext.jsx'

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const Events = lazy(() => import('./pages/Events.jsx'))
const Participants = lazy(() => import('./pages/Participants.jsx'))
const Prizes = lazy(() => import('./pages/Prizes.jsx'))
const Raffle = lazy(() => import('./pages/Raffle.jsx'))
const Winners = lazy(() => import('./pages/Winners.jsx'))
const History = lazy(() => import('./pages/History.jsx'))
const Settings = lazy(() => import('./pages/Settings.jsx'))
const About = lazy(() => import('./pages/About.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))
const Privacy = lazy(() => import('./pages/Privacy.jsx'))
const Terms = lazy(() => import('./pages/Terms.jsx'))
const PresentationMode = lazy(() => import('./components/PresentationMode.jsx'))
const EventPreview = lazy(() => import('./pages/EventPreview.jsx'))

function AdminLayout() {
  const [menu, setMenu] = useState(false)
  const closeMenu = useCallback(() => setMenu(false), [])
  const location = useLocation()
  return (
    <div className="relative min-h-screen">
      <Sidebar mobileOpen={menu} onClose={closeMenu} />
      <MobileTabBar onMore={() => setMenu((m) => !m)} moreOpen={menu} />
      <ConsentBanner />
      <div className="lg:pl-64 relative z-10">
        <Navbar onMenu={() => setMenu(true)} />
        <main id="main" className="px-4 sm:px-6 lg:px-8 pt-6 rr-mobile-pad max-w-[1500px] mx-auto">
          <StorageNotice />
          <Suspense fallback={<Loader />}>
            <AnimatePresence mode="wait">
              <motion.div key={location.pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
                <Routes location={location}>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/events" element={<Events />} />
                  <Route path="/participants" element={<Participants />} />
                  <Route path="/prizes" element={<Prizes />} />
                  <Route path="/raffle" element={<Raffle />} />
                  <Route path="/winners" element={<Winners />} />
                  <Route path="/history" element={<History />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="/terms" element={<Terms />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </motion.div>
            </AnimatePresence>
          </Suspense>
        </main>
      </div>
    </div>
  )
}

/**
 * Anonymous, cookie-free page-view statistics (Vercel Web Analytics).
 * Only the page path is reported: never raffle data. Event ids in preview
 * URLs are replaced so they are not sent and previews group together.
 */
function stripIds(event) {
  // Consent can be withdrawn after the script has loaded: then send nothing.
  try {
    if (JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null')?.analytics !== true) return null
  } catch {
    return null
  }
  const url = new URL(event.url)
  url.pathname = url.pathname.replace(/^\/preview\/[^/]+/, '/preview/[event]')
  url.search = ''
  url.hash = ''
  return { ...event, url: url.toString() }
}

export default function App() {
  const consent = useConsent()
  const { theme } = useTheme()
  const { state } = useStore()
  const location = useLocation()
  const fullScreenRoute = location.pathname.startsWith('/present') || location.pathname.startsWith('/preview')
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[1000] rr-btn rr-btn-primary">
        Skip to content
      </a>
      <AppEffects />
      {consent.analytics && <Analytics beforeSend={stripIds} />}
      <ThemeDecorations theme={theme} effects={state.settings.effects} stage={fullScreenRoute} />
      {fullScreenRoute ? (
        <Suspense fallback={<Loader label="Preparing stage…" />}>
          <Routes>
            <Route path="/present" element={<PresentationMode />} />
            <Route path="/preview/:eventId" element={<EventPreview />} />
          </Routes>
        </Suspense>
      ) : (
        <AdminLayout />
      )}
    </>
  )
}
