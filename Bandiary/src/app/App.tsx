import MobileLayout from '@/app/layouts/MobileLayout'
import ToastProvider from '@/app/providers/ToastProvider'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import HomePage from '@/pages/home'
import LoginPage from '@/pages/login'
import MusicsheetPage from '@/pages/musicsheet'
import NoticePage from '@/pages/notice'
import PlacePage from '@/pages/place'
import SchedulePage from '@/pages/schedule'

import ProtectedRoute from '@/app/router/ProtectedRoute'

import '@/app/App.css'

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <MobileLayout>
          <Routes>
            <Route path='/' element={<Navigate to="/login" replace />}></Route>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/home" element={
              <ProtectedRoute>
                <HomePage />
              </ProtectedRoute>
            } />
            <Route path="/place" element={
              <ProtectedRoute>
                <PlacePage />
              </ProtectedRoute>
            } />
            <Route path="/musicsheet" element={
              <ProtectedRoute>
                <MusicsheetPage />
              </ProtectedRoute>
            } />
            <Route path="/schedule" element={
              <ProtectedRoute>
                <SchedulePage />
              </ProtectedRoute>
            } />
            <Route path="/notice" element={
              <ProtectedRoute>
                <NoticePage />
              </ProtectedRoute>
            } />
          </Routes>
        </MobileLayout>
      </ToastProvider>
    </BrowserRouter>
  )
}

export default App
