import { useEffect, useRef } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigationType, useParams } from 'react-router-dom'
import { ProtectedRoute } from '../features/auth/ProtectedRoute'
import LoginPage from '../features/auth/LoginPage'
import BasvuruPublicPage from '../features/basvuru/BasvuruPublicPage'
import BasvuruDetailPage from '../features/basvuru/BasvuruDetailPage'
import BasvuruEditPage from '../features/basvuru/BasvuruEditPage'
import HomePage from '../features/site/HomePage'
import PublicSiteLayout from '../features/site/PublicSiteLayout'
import SiteDuyurularPage from '../features/site/SiteDuyurularPage'
import SssPage from '../features/site/SssPage'
import StokPage from '../features/stok/StokPage'
import BagiscilarPage from '../features/bagisci/BagiscilarPage'
import Layout from '../shared/components/Layout'
import NotFoundPage from '../shared/components/NotFoundPage'
import VakaListPage from '../features/vaka/VakaListPage'
import VakaDetailPage from '../features/vaka/VakaDetailPage'
import TespitFormPage from '../features/tespit/TespitFormPage'
import TespitDetailPage from '../features/tespit/TespitDetailPage'
import {
  decodeKayitParam,
  kayitPath,
  PANEL_BASE,
  panelPath,
  tespitPath,
  tespitYeniPath,
} from '../shared/utils/kayitPath'

function LegacyTespitRedirect({ edit = false }: { edit?: boolean }) {
  const { id } = useParams()
  if (!id) return <Navigate to={panelPath()} replace />
  return <Navigate to={edit ? tespitPath(id, true) : tespitPath(id)} replace />
}

function LegacyVakaRedirect() {
  const { kayitNo } = useParams()
  return <Navigate to={kayitPath(decodeKayitParam(kayitNo))} replace />
}

function LegacyKayitDuzenleRedirect() {
  const { kayitNo } = useParams()
  return <Navigate to={tespitPath(decodeKayitParam(kayitNo), true)} replace />
}

/** Eski panel kökü /kayit/... → /panel/kayit/... */
function LegacyRootKayitRedirect() {
  const { kayitNo, '*': rest } = useParams()
  const base = kayitPath(decodeKayitParam(kayitNo))
  const suffix = rest ? `/${rest}` : ''
  return <Navigate to={`${base}${suffix}`} replace />
}

function ScrollManager() {
  const { key, pathname } = useLocation()
  const navType = useNavigationType()
  const positionsRef = useRef<Map<string, number>>(new Map())

  useEffect(() => {
    const saveCurrent = () => {
      positionsRef.current.set(key, window.scrollY)
    }
    window.addEventListener('scroll', saveCurrent, { passive: true })
    return () => {
      saveCurrent()
      window.removeEventListener('scroll', saveCurrent)
    }
  }, [key])

  useEffect(() => {
    // SSS vb. sayfadan ana sayfa bölümüne giderken üste sıfırlama — hedef kaydırmayı bozmasın
    try {
      if (sessionStorage.getItem('uk-home-scroll-to')) return
    } catch {
      /* ignore */
    }
    if (navType === 'POP') {
      const saved = positionsRef.current.get(key)
      if (typeof saved === 'number') {
        requestAnimationFrame(() => window.scrollTo({ top: saved, left: 0, behavior: 'auto' }))
        return
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [key, pathname, navType])

  return null
}

export default function App() {
  return (
    <>
      <ScrollManager />
      <Routes>
      {/* Genel site */}
      <Route element={<PublicSiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="sss" element={<SssPage />} />
      </Route>

      <Route path="/giris" element={<LoginPage />} />
      <Route path="/basvuru" element={<BasvuruPublicPage />} />

      {/* Yönetim paneli */}
      <Route path={PANEL_BASE} element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route index element={<VakaListPage />} />
          <Route path="duyurular" element={<SiteDuyurularPage />} />
          <Route path="stok" element={<StokPage />} />
          <Route path="bagiscilar" element={<BagiscilarPage />} />

          <Route path="kayit/yeni" element={<TespitFormPage />} />
          <Route path="kayit/:kayitNo" element={<VakaDetailPage />} />
          <Route path="kayit/:kayitNo/basvuru" element={<BasvuruDetailPage />} />
          <Route path="kayit/:kayitNo/basvuru/duzenle" element={<BasvuruEditPage />} />
          <Route path="kayit/:kayitNo/tespit" element={<TespitDetailPage />} />
          <Route path="kayit/:kayitNo/tespit/yeni" element={<TespitFormPage />} />
          <Route path="kayit/:kayitNo/tespit/duzenle" element={<TespitFormPage />} />
          <Route path="kayit/:kayitNo/duzenle" element={<LegacyKayitDuzenleRedirect />} />

          <Route path="vaka/:kayitNo" element={<LegacyVakaRedirect />} />
          <Route path="tespit/yeni" element={<Navigate to={tespitYeniPath()} replace />} />
          <Route path="tespit/:id" element={<LegacyTespitRedirect />} />
          <Route path="tespit/:id/duzenle" element={<LegacyTespitRedirect edit />} />

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>

      {/* Eski URL’ler → panel */}
      <Route path="/kayit/yeni" element={<Navigate to={tespitYeniPath()} replace />} />
      <Route path="/kayit/:kayitNo/*" element={<LegacyRootKayitRedirect />} />
      <Route path="/vaka/:kayitNo" element={<LegacyVakaRedirect />} />
      <Route path="/tespit/yeni" element={<Navigate to={tespitYeniPath()} replace />} />
      <Route path="/tespit/:id" element={<LegacyTespitRedirect />} />
      <Route path="/tespit/:id/duzenle" element={<LegacyTespitRedirect edit />} />

      <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  )
}

/*
 * إِنَّا فَتَحْنَا لَكَ فَتْحًا مُّبِينًا
 * "Şüphesiz biz sana apaçık bir fetih verdik." (Fetih 48/1)
 */
