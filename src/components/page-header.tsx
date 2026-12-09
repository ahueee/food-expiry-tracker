import { ChevronLeftIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useGoBack } from '@/hooks/use-go-back'

export function PageHeader({ title }: { title: string }) {
  const goBack = useGoBack()
  return (
    <header className="sticky top-0 z-10 flex items-center gap-1 border-b bg-background/95 px-2 pt-[env(safe-area-inset-top)] backdrop-blur">
      <Button variant="ghost" size="icon" onClick={goBack} aria-label="返回">
        <ChevronLeftIcon />
      </Button>
      <h1 className="py-3 text-base font-semibold">{title}</h1>
    </header>
  )
}
