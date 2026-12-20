import { createRoot } from 'react-dom/client'
import './index.css'
import { LanguageProvider } from '@/lib/language'
import { DocumentSampleDialog } from '@/features/progress/samples/DocumentSampleDialog'
import type { SampleKind } from '@/features/progress/samples/documentSamples'
const kind = (new URLSearchParams(location.search).get('k') ?? 'id') as SampleKind
createRoot(document.getElementById('root')!).render(
  <LanguageProvider><DocumentSampleDialog kind={kind} name="Valid government ID" open onOpenChange={() => {}} /></LanguageProvider>,
)
