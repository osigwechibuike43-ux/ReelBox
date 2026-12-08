import { lazy } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { AppLayout, BareLayout } from '@/components/layout/AppLayout'
import { GuestOnly, RequireAdmin, RequireAuth } from '@/components/layout/Guards'
import Home from '@/pages/Home'

const Browse = lazy(() => import('@/pages/Browse'))
const FreeMovies = lazy(() => import('@/pages/FreeMovies'))
const Search = lazy(() => import('@/pages/Search'))
const TitleDetail = lazy(() => import('@/pages/TitleDetail'))
const Person = lazy(() => import('@/pages/Person'))
const WatchFree = lazy(() => import('@/pages/WatchFree'))
const WatchUpload = lazy(() => import('@/pages/WatchUpload'))
const Library = lazy(() => import('@/pages/Library'))
const Account = lazy(() => import('@/pages/Account'))
const About = lazy(() => import('@/pages/About'))
const NotFound = lazy(() => import('@/pages/NotFound'))
const Login = lazy(() => import('@/pages/auth/Login'))
const Signup = lazy(() => import('@/pages/auth/Signup'))
const ForgotPassword = lazy(() => import('@/pages/auth/ForgotPassword'))
const ResetPassword = lazy(() => import('@/pages/auth/ResetPassword'))
const AuthCallback = lazy(() => import('@/pages/auth/AuthCallback'))
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard'))
const VideoForm = lazy(() => import('@/pages/admin/VideoForm'))

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/movies', element: <Browse key="movie" type="movie" /> },
      { path: '/tv', element: <Browse key="tv" type="tv" /> },
      { path: '/free', element: <FreeMovies /> },
      { path: '/search', element: <Search /> },
      { path: '/movie/:id', element: <TitleDetail key="movie" type="movie" /> },
      { path: '/tv/:id', element: <TitleDetail key="tv" type="tv" /> },
      { path: '/person/:id', element: <Person /> },
      { path: '/watch/free/:id', element: <WatchFree /> },
      { path: '/watch/v/:slug', element: <WatchUpload /> },
      { path: '/about', element: <About /> },
      { path: '/library', element: <RequireAuth><Library /></RequireAuth> },
      { path: '/account', element: <RequireAuth><Account /></RequireAuth> },
      { path: '/admin', element: <RequireAdmin><AdminDashboard /></RequireAdmin> },
      { path: '/admin/videos/new', element: <RequireAdmin><VideoForm key="new" /></RequireAdmin> },
      { path: '/admin/videos/:id', element: <RequireAdmin><VideoForm /></RequireAdmin> },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    element: <BareLayout />,
    children: [
      { path: '/login', element: <GuestOnly><Login /></GuestOnly> },
      { path: '/signup', element: <GuestOnly><Signup /></GuestOnly> },
      { path: '/forgot-password', element: <ForgotPassword /> },
      { path: '/auth/reset-password', element: <ResetPassword /> },
      { path: '/auth/callback', element: <AuthCallback /> },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
