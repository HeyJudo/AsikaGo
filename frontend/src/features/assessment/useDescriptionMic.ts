import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { ApiError, apiFetch } from '@/lib/api'
import type { components } from '@/lib/api-types'
import { useStrings } from '@/lib/language'
import { assessmentStrings, type AssessmentStrings } from './assessmentStrings'
import { appendTranscript, DESCRIPTION_LIMIT, NO_SPEECH, recordDescription, recordingType } from './descriptionAudio'

type Phase = 'idle' | 'permission' | 'recording' | 'writing'

function micMessage(error: unknown, s: AssessmentStrings) {
  if (error instanceof ApiError && error.status === 429) {
    let title: unknown
    try { title = JSON.parse(error.body).title } catch { /* A proxy may return plain text. */ }
    return title === 'Daily audio limit reached' ? s.micDailyLimit : s.micRateLimit
  }
  if (error instanceof Error) {
    if (error.name === 'NotAllowedError') return s.micBlocked
    if (error.name === 'NotFoundError') return s.micNotFound
    if (error.message === NO_SPEECH) return s.micNoSpeech
  }
  return s.micUnavailable
}

function translateAppendNotice(notice: string, s: AssessmentStrings) {
  if (notice === NO_SPEECH) return s.micNoSpeech
  if (notice === assessmentStrings.en.micNoRoom) return s.micNoRoom
  if (notice === assessmentStrings.en.micPartialFit) return s.micPartialFit
  return notice
}

export function useDescriptionMic(activeDraft: string | null) {
  const s = useStrings(assessmentStrings)
  const [phase, setPhase] = useState<Phase>('idle')
  const [seconds, setSeconds] = useState(0)
  const [notice, setNotice] = useState('')
  const [added, setAdded] = useState(false)
  const [review, setReview] = useState(false)
  const attempt = useRef<AbortController | null>(null)
  const stop = useRef<(() => void) | null>(null)
  const mimeType = activeDraft ? recordingType() : undefined

  const cancel = useCallback(() => {
    attempt.current?.abort()
    attempt.current = null
    stop.current = null
    setPhase('idle')
    setNotice('')
    setReview(false)
  }, [])

  useLayoutEffect(() => () => {
    cancel()
    setAdded(false)
  }, [activeDraft, cancel])

  async function start(draft: string, onText: (text: string) => void, reviewMessage = s.micReview) {
    if (!mimeType || attempt.current || draft.length >= DESCRIPTION_LIMIT) return
    const controller = new AbortController()
    attempt.current = controller
    setNotice('')
    setReview(false)
    setSeconds(0)
    setPhase('permission')
    let timeout: ReturnType<typeof setTimeout> | undefined
    try {
      const form = await recordDescription(mimeType, controller.signal, finish => {
        stop.current = finish
        setPhase('recording')
      }, elapsed => { if (attempt.current === controller) setSeconds(elapsed) })
      controller.signal.throwIfAborted()
      setPhase('writing')
      timeout = setTimeout(() => {
        if (attempt.current !== controller) return
        cancel()
        setNotice(s.micUnavailable)
      }, 20_000)
      const result = await apiFetch<components['schemas']['TranscribeResponse']>('/api/assistant/transcribe', {
        method: 'POST', body: form, signal: controller.signal,
      })
      controller.signal.throwIfAborted()
      const next = appendTranscript(draft, result.text, reviewMessage)
      if (next.added) {
        onText(next.text)
        setAdded(true)
        setReview(true)
      }
      setNotice(translateAppendNotice(next.notice, s))
    } catch (error) {
      if (attempt.current === controller) setNotice(micMessage(error, s))
    } finally {
      clearTimeout(timeout)
      if (attempt.current === controller) {
        attempt.current = null
        stop.current = null
        setPhase('idle')
      }
    }
  }

  return { supported: !!mimeType, phase, seconds, notice, added, review,
    busy: phase === 'recording' || phase === 'writing', start, stop: () => stop.current?.(), cancel }
}
