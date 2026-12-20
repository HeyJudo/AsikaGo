import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { cn } from '@/lib/utils'

// Release 1 language switch (D49). Strings live next to each feature as Record<Lang, typeof en>.
export type Lang = 'en' | 'fil'

const STORAGE_KEY = 'asikago.lang'
let fallbackLang: Lang = 'en'

export function getCurrentLanguage(): Lang {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'fil' ? 'fil' : 'en'
  } catch {
    return fallbackLang
  }
}

const LanguageContext = createContext<{ lang: Lang; setLang: (lang: Lang) => void }>({
  lang: 'en',
  setLang: () => {},
})

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(getCurrentLanguage)

  const setLang = (next: Lang) => {
    fallbackLang = next
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // ponytail: private mode, the choice just lasts for this visit
    }
    setLangState(next)
  }

  useEffect(() => {
    document.documentElement.lang = lang
    fallbackLang = lang
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // ponytail: private mode, the choice just lasts for this visit
    }
  }, [lang])

  return <LanguageContext.Provider value={{ lang, setLang }}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  return useContext(LanguageContext)
}

export function useStrings<T>(table: Record<Lang, T>): T {
  return table[useLanguage().lang]
}

// Critically damped, no overshoot (~0.3 s).
const KNOB_SPRING = { type: 'spring', stiffness: 420, damping: 40 } as const

export function LanguageSwitch({ className }: { className?: string }) {
  const { lang, setLang } = useLanguage()
  const fil = lang === 'fil'
  const label = (on: boolean) => cn('text-xs transition-colors sm:text-sm', on ? 'font-semibold text-white' : 'font-medium text-white/80')

  return (
    <button
      type="button"
      role="switch"
      aria-checked={fil}
      aria-label="Filipino"
      onClick={() => setLang(fil ? 'en' : 'fil')}
      className={cn(
        'flex min-h-11 items-center gap-1.5 rounded-full sm:gap-2 px-1 outline-none focus-visible:ring-2 focus-visible:ring-white',
        className,
      )}
    >
      <span lang="en" className={label(!fil)}>
        <span className="max-[359px]:hidden">English</span>
        <span className="min-[360px]:hidden">EN</span>
      </span>
      <span className="relative h-6.5 w-11 shrink-0 rounded-full bg-white/20">
        <motion.span
          aria-hidden="true"
          className="bg-gold absolute top-0.75 left-0.75 size-5 rounded-full shadow-[0_1px_3px_rgba(20,33,91,0.25)]"
          animate={{ x: fil ? 18 : 0 }}
          transition={KNOB_SPRING}
          initial={false}
        />
      </span>
      <span lang="fil" className={label(fil)}>
        <span className="max-[359px]:hidden">Filipino</span>
        <span className="min-[360px]:hidden">FIL</span>
      </span>
    </button>
  )
}
