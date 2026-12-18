import { useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/app/AuthProvider'
import { apiFetch } from '@/lib/api'
import { saveRequirementPrepared, setPrepared, useMe, type Documents, type Me } from '@/lib/queries'
import { createTalkSession, type TalkState } from './talkSession'

export function useTalkMode(open: boolean, stepNumber: number | null) {
  const { user, session } = useAuth()
  const me = useMe()
  const client = useQueryClient()
  const location = useLocation()
  const metadata = user?.app_metadata
  const eligible = !!(user?.email && !user.is_anonymous && me.data?.id === user.id &&
    !me.data.isAnonymous && me.data.voiceEnabled && (metadata?.provider === 'google' ||
      (Array.isArray(metadata?.providers) && metadata.providers.includes('google'))))
  const [state, setState] = useState<TalkState | null>(null)
  const owner = useRef<ReturnType<typeof createTalkSession> | null>(null)

  useLayoutEffect(() => () => {
    const previous = owner.current
    owner.current = null
    previous?.stop()
    setState(null)
  }, [open, user?.id, location.key, stepNumber])

  useLayoutEffect(() => {
    if (!eligible) owner.current?.stop('Talk is no longer available.')
  }, [eligible])

  function start() {
    if (!open || !eligible || !session || (state && (state.phase !== 'ended' || state.saving))) return
    // A confirmed save and its verification must stay with the account that started Talk.
    const headers = { Authorization: `Bearer ${session.access_token}` }
    const talk = createTalkSession({
      connect: (sdp, signal) => apiFetch('/api/assistant/voice-session', {
        method: 'POST', body: JSON.stringify({ sdp, stepNumber }), headers, signal,
      }),
      document: async id => {
        const docs = await apiFetch<Documents>('/api/roadmap/documents', { headers, cache: 'no-store', signal: AbortSignal.timeout(20_000) })
        return docs.steps.flatMap(step => step.requirements).find(req => req.id === id)
      },
      prepare: async id => {
        await saveRequirementPrepared(id, true, { headers, signal: AbortSignal.timeout(20_000) })
        if (owner.current === talk) client.setQueryData<Documents>(['roadmap-documents'], docs =>
          docs && setPrepared(docs, id, true))
      },
      refreshChecklist: () => {
        for (const key of ['roadmap-documents', 'roadmap-step', 'roadmap']) {
          void client.invalidateQueries({ queryKey: [key] })
        }
      },
      refreshEligibility: () => {
        // A failed background eligibility check must keep the open text conversation usable.
        void apiFetch<Me>('/api/me', { headers, cache: 'no-store' }).then(fresh => {
          if (owner.current === talk && fresh.id === user.id) client.setQueryData(['me', user.id], fresh)
        }).catch(() => {})
      },
    }, next => { if (owner.current === talk) setState(next) })
    owner.current = talk
    void talk.start()
  }
  return { state, eligible, start, stop: () => owner.current?.stop(),
    confirm: (yes: boolean) => { void owner.current?.confirm(yes) },
    clearNotice: () => setState(prev => prev?.notice && !prev.ended ? null : prev) }
}
