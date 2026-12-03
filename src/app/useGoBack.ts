import { useLocation, useNavigate } from 'react-router'

/** Go back in history, or to `fallback` when this page was opened directly (a link or a refresh). */
export function useGoBack(fallback: string) {
  const navigate = useNavigate()
  const location = useLocation()
  return () => (location.key === 'default' ? navigate(fallback, { replace: true }) : navigate(-1))
}
