import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import ProfileSelect from './pages/ProfileSelect'
import Movies from './pages/Movies'
import Shows from './pages/Shows'
import Sports from './pages/Sports'
import ContentDetail from './pages/ContentDetail'
import Watchlist from './pages/Watchlist'
import Search from './pages/Search'
import Subscription from './pages/Subscription'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/profiles" element={<ProfileSelect />} />
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="movies" element={<Movies />} />
        <Route path="movies/:id" element={<ContentDetail />} />
        <Route path="shows" element={<Shows />} />
        <Route path="shows/:id" element={<ContentDetail />} />
        <Route path="sports" element={<Sports />} />
        <Route path="watchlist" element={<Watchlist />} />
        <Route path="search" element={<Search />} />
        <Route path="subscription" element={<Subscription />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
