import { useCallback, useEffect, useRef, useState } from 'react'
import { spokenAnswer } from './chat'

export function useReadAloud() {
  const utterance = useRef<SpeechSynthesisUtterance | null>(null)
  const [reading, setReading] = useState<number | null>(null)
  const [failed, setFailed] = useState<number | null>(null)
  const synth = globalThis.speechSynthesis
  const supported = !!synth && typeof SpeechSynthesisUtterance === 'function'

  const stop = useCallback(() => {
    if (utterance.current) {
      utterance.current = null
      synth.cancel()
    }
    setReading(null)
    setFailed(null)
  }, [synth])

  useEffect(() => {
    if (supported) synth.getVoices() // Some browsers populate the voice list after the first request.
    return stop
  }, [supported, synth, stop])

  function toggle(index: number, answer: string) {
    stop()
    if (!supported || reading === index) return
    try {
      const speech = new SpeechSynthesisUtterance(spokenAnswer(answer))
      const voice = synth.getVoices().find(v => v.lang.toLowerCase().replace('_', '-') === 'fil-ph')
      if (voice) {
        speech.voice = voice
        speech.lang = voice.lang
      }
      function finish(error: boolean) {
        if (utterance.current !== speech) return
        utterance.current = null
        setReading(null)
        if (error) setFailed(index)
      }
      speech.onend = () => finish(false)
      speech.onerror = () => finish(true)
      utterance.current = speech
      setReading(index)
      synth.speak(speech)
    } catch {
      stop()
      setFailed(index)
    }
  }

  return { supported, reading, failed, toggle, stop }
}
