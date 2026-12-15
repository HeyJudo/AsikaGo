import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { ApiError, apiFetch } from '@/lib/api'
import type { components } from '@/lib/api-types'
import { appendTranscript, DESCRIPTION_LIMIT, NO_SPEECH, recordDescription, recordingType } from './descriptionAudio'

type Phase = 'idle' | 'permission' | 'recording' | 'writing'
const UNAVAILABLE = 'We couldn’t write down what you said, so you can type instead.'

function micMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 429) {
    let title: unknown
    try { title = JSON.parse(error.body).title } catch { /* A proxy may return plain text. */ }
    return title === 'Daily audio limit reached'
      ? 'You’ve used the mic a lot today, so you can type instead.'
      : 'Please try the mic again later. You can still type.'
  }
  if (error instanceof Error) {
    if (error.name === 'NotAllowedError') return 'Your mic is blocked, so you can type instead.'
    if (error.name === 'NotFoundError') return 'We couldn’t find a mic, so you can type instead.'
    if (error.message === NO_SPEECH) return NO_SPEECH
  }
  return UNAVAILABLE
}

export function useDescriptionMic(activeDraft: string | null) {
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

  async function start(draft: string, onText: (text: string) => void, reviewMessage?: string) {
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
        setNotice(UNAVAILABLE)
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
      setNotice(next.notice)
    } catch (error) {
      if (attempt.current === controller) setNotice(micMessage(error))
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
