import { useNavigate } from 'react-router'

/** 有 App 內的上一頁就退回去（保留清單篩選），從外部直接打開則回首頁。 */
export function useGoBack() {
  const navigate = useNavigate()
  return () => {
    if ((window.history.state as { idx?: number } | null)?.idx) navigate(-1)
    else navigate('/', { replace: true })
  }
}
