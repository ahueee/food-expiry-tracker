import { useState } from 'react'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { useStore } from '@/lib/store'

export function SettingsPage() {
  const { apiKey, setApiKey } = useStore()
  const [draft, setDraft] = useState(apiKey)
  const unchanged = draft.trim() === apiKey

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    setApiKey(draft)
  }

  return (
    <>
      <PageHeader title="設定" />
      <main className="p-4">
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
