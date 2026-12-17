import { spokenAnswer } from './chat.ts'

export type Playback = { reading: number | null, failed: number | null }

export function createReadAloud(
  synth: SpeechSynthesis,
  update: (state: Playback) => void,
  makeSpeech = (text: string) => new SpeechSynthesisUtterance(text),
) {
  let active: SpeechSynthesisUtterance | null = null
  let reading: number | null = null
  let voices = synth.getVoices()
  let pending: (() => void) | null = null
  let timer: ReturnType<typeof setTimeout>

  function refreshVoices() {
    voices = synth.getVoices()
    if (voices.length) pending?.()
  }
  synth.addEventListener('voiceschanged', refreshVoices)

  function stop() {
    const speaking = active
    active = null
    reading = null
    pending = null
    clearTimeout(timer)
    if (speaking) synth.cancel()
    update({ reading, failed: null })
  }

  function toggle(index: number, answer: string) {
    const same = reading === index
    stop()
    if (same) return
    reading = index
    update({ reading, failed: null })

    function play() {
      pending = null
      clearTimeout(timer)
      try {
        const speech = makeSpeech(spokenAnswer(answer))
        const voice = voices.find(v => v.lang.toLowerCase().replace('_', '-') === 'fil-ph')
        if (voice) {
          speech.voice = voice
          speech.lang = voice.lang
        }
        function finish(error: boolean) {
          if (active !== speech) return
          active = null
          reading = null
          update({ reading, failed: error ? index : null })
        }
        speech.onend = () => finish(false)
        speech.onerror = () => finish(true)
        active = speech
        synth.speak(speech)
      } catch {
        stop()
        update({ reading: null, failed: index })
      }
    }

    if (voices.length) play()
    else {
      // Give the first voice list a chance to arrive, even if the browser never fires the event.
      pending = play
      timer = setTimeout(play, 300)
    }
  }

  function dispose() {
    synth.removeEventListener('voiceschanged', refreshVoices)
    stop()
  }

  return { toggle, stop, dispose }
}
