import { useEffect, useRef, useState } from 'react'
import { createReadAloud, type Playback } from './readAloud'

export function useReadAloud() {
  const player = useRef<ReturnType<typeof createReadAloud> | null>(null)
  const [state, setState] = useState<Playback>({ reading: null, failed: null })
  const synth = globalThis.speechSynthesis
  const supported = !!synth && typeof SpeechSynthesisUtterance === 'function'

  useEffect(() => {
    if (!supported) return
    const playback = createReadAloud(synth, setState)
    player.current = playback
    return () => {
      player.current = null
      playback.dispose()
    }
  }, [supported, synth])

  return {
    supported,
    ...state,
    toggle: (index: number, answer: string) => player.current?.toggle(index, answer),
    stop: () => player.current?.stop(),
  }
}
