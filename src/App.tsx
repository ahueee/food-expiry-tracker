import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { AddItemPage } from '@/pages/add-item'
import { EditItemPage } from '@/pages/edit-item'
import { HomePage } from '@/pages/home'
import { SettingsPage } from '@/pages/settings'

// 拍照頁含 Claude SDK，獨立載入，首頁開得快
const ScanPage = lazy(() => import('@/pages/scan').then((m) => ({ default: m.ScanPage })))

export function App() {
  return (
    <Routes>
      <Route index element={<HomePage />} />
      <Route
        path="scan"
        element={
          <Suspense fallback={<div className="fixed inset-0 bg-black" />}>
            <ScanPage />
          </Suspense>
        }
      />
      <Route path="add" element={<AddItemPage />} />
      <Route path="item/:id" element={<EditItemPage />} />
      <Route path="settings" element={<SettingsPage />} />
      <Route path="*" element={<HomePage />} />
    </Routes>
  )
}
