import { useState } from 'react'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { HomeView } from '@/lib/storage'
import { useStore } from '@/lib/store'

export function SettingsPage() {
  const { apiKey, setApiKey, view, setView } = useStore()
  const [draft, setDraft] = useState(apiKey)
  const unchanged = draft.trim() === apiKey

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    setApiKey(draft)
  }

  return (
    <>
      <PageHeader title="設定" />
      <main className="flex flex-col gap-4 p-4">
        <Card>
          <CardHeader>
            <CardTitle id="view-title">首頁顯示</CardTitle>
          </CardHeader>
          <CardContent>
            <ToggleGroup
              type="single"
              variant="outline"
              value={view}
              onValueChange={(v) => v && setView(v as HomeView)}
              aria-labelledby="view-title"
              className="w-full"
            >
              <ToggleGroupItem value="list" className="flex-1">
                清單
              </ToggleGroupItem>
              <ToggleGroupItem value="fridge" className="flex-1">
                冰箱
              </ToggleGroupItem>
            </ToggleGroup>
          </CardContent>
        </Card>
        <form onSubmit={save}>
          <Card>
            <CardHeader>
              <CardTitle>
                <span translate="no">Claude API</span> 金鑰
              </CardTitle>
              <CardDescription>拍照辨識用，只存在這支手機</CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="api-key" className="sr-only">
                    Claude API 金鑰
                  </FieldLabel>
                  <Input
                    id="api-key"
                    name="api-key"
                    type="password"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="sk-ant-…"
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                </Field>
              </FieldGroup>
            </CardContent>
            <CardFooter>
              <Button type="submit" className="w-full" disabled={unchanged}>
                {unchanged && apiKey ? '已儲存' : '儲存金鑰'}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </main>
    </>
  )
}
