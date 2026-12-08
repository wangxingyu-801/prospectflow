import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { chinese } from './translations'

type Language = 'en' | 'zh'
const LanguageContext = createContext<{ language: Language; setLanguage: (language: Language) => void }>({ language: 'en', setLanguage: () => {} })

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    try { return localStorage.getItem('prospectflow-language') === 'zh' ? 'zh' : 'en' } catch { return 'en' }
  })
  useEffect(() => {
    document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en'
    try { localStorage.setItem('prospectflow-language', language) } catch { /* Storage may be disabled. */ }
  }, [language])
  return <LanguageContext.Provider value={{ language, setLanguage }}>{children}</LanguageContext.Provider>
}

export function useTranslation() {
  const { language } = useContext(LanguageContext)
  return (text: string) => language === 'zh' ? chinese[text] ?? text : text
}

const regionNames: Record<string, string> = {}
try {
  const english = new Intl.DisplayNames(['en'], { type: 'region' })
  const chineseNames = new Intl.DisplayNames(['zh-CN'], { type: 'region' })
  for (let a = 65; a <= 90; a++) for (let b = 65; b <= 90; b++) {
    const code = String.fromCharCode(a, b)
    const name = english.of(code)
    const translated = chineseNames.of(code)
    if (name && translated && name !== code && translated !== code) regionNames[name] = translated
  }
} catch { /* Older browsers can continue to show English market names. */ }

export function useMarketLabel() {
  const { language } = useContext(LanguageContext)
  return (market: string) => language === 'zh' ? regionNames[market] ?? chinese[market] ?? market : market
}

export function LanguageSelector() {
  const { language, setLanguage } = useContext(LanguageContext)
  return <label className="language-selector"><span aria-hidden="true">🌐</span><span className="sr-only">Language / 语言</span>
    <select aria-label="Language / 语言" value={language} onChange={(event) => setLanguage(event.target.value === 'zh' ? 'zh' : 'en')}>
      <option value="en">English</option><option value="zh">中文</option>
    </select>
  </label>
}
