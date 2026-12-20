import type { Lang } from '@/lib/language'
import type { SampleKind } from '@/features/progress/samples/documentSamples'

type Check = { title: string; text: string }
type SampleContent = { source: string; intro: string; checks: Check[]; note?: string; imageLabel?: string }

function listSteps(steps: readonly number[], and: string): string {
  if (steps.length <= 1) return steps.join('')
  return `${steps.slice(0, -1).join(', ')} ${and} ${steps[steps.length - 1]}`
}

const en = {
  sourceFor: (name: string) => `Source for ${name}`,
  checkedOn: (date: string) => `Checked ${date}`,
  viewSource: 'View official source',
  newTab: ' (opens in a new tab)',
  downloadForm: 'Download form (PDF)',
  forNameNewTab: (name: string) => ` for ${name} (opens in a new tab)`,
  saveError: "We couldn't save this. Check your connection and try again.",
  doesntApplyLabel: "Doesn't apply:",
  itApplies: 'It applies to me',
  doesntApplyQuestion: "Doesn't apply to me?",
  doesntApplyAria: (name: string) => `${name}: doesn't apply to me?`,
  whyDoesntApply: "Why doesn't it apply to you?",
  placeholder: 'For example: my place is not newly built.',
  saving: 'Saving…',
  saveDoesntApply: "Save, it doesn't apply",
  cancel: 'Cancel',
  sourceLine: (name: string) => `Source: ${name}`,
  checkedParen: (date: string) => `(checked ${date})`,
  alsoNeededIn: (steps: readonly number[]) => `Also needed in ${steps.length > 1 ? 'steps' : 'step'} ${listSteps(steps, 'and')}`,
  signInToAddPhoto: 'Sign in to add photo',

  seeSample: 'See sample',
  whatToCheck: 'What to check',
  seeSampleAria: (name: string) => `See sample: ${name}`,
  whatToCheckAria: (name: string) => `What to check: ${name}`,
  closeDialog: 'Close',
  sampleNote: 'Fictional example. Your own document may look a little different.',
  numbered: 'Gold numbers on the picture match the list below.',
  basedOn: (source: string) => `Based on ${source}, checked Dec 2026`,

  allDocuments: 'All documents',
  myRoadmap: 'My roadmap',
  readyOf: (ready: number, total: number) => `${ready} of ${total} ready`,
  allReady: 'All ready',
  missing: (n: number) => `${n} missing`,
  doesntApplyShort: "Doesn't apply",
  doesntApplyToYou: "Doesn't apply to you",
  optional: 'Optional',
  onlyForSome: 'Only for some businesses',
  plusOnlyForSome: (n: number) => `+${n} only for some businesses`,
  ready: 'Ready',
  documentsReady: 'Documents ready',
  documentsReadyText: (ready: number, total: number) => `${ready} of ${total} documents ready`,
  next: 'Next',
  comingUp: 'Coming up',
  done: 'Done',
  openStep: (n: number) => `Open step ${n}`,
  stepLine: (n: number, name: string) => `Step ${n} ${name}`,
  stepDoneSr: (n: number, name: string, ready: number, total: number) =>
    `Step ${n}, ${name}, done, ${ready} of ${total} ready`,
  loading: 'Finding your documents…',
  nothingYet: 'Nothing to bring yet.',
  backToRoadmap: 'Back to my roadmap',

  samples: {
    id: {
      source: 'the PSA PhilSys PhilID design and the LTO driver’s license charter',
      intro: 'Look at these 4 parts of your ID.',
      imageLabel: 'Sample PhilID, front and back, with 4 numbered parts to check',
      checks: [
        { title: 'Full legal name', text: 'It must match the name on your DTI, Pasig application and BIR forms, including middle name and suffix.' },
        { title: 'Printed address', text: 'BIR needs an ID that shows your address. A passport does not.' },
        { title: 'Card number', text: 'Copy it exactly when a form asks for your ID number.' },
        { title: 'Both sides', text: 'Photocopy the front and back, and keep the QR code clear. The PhilID has no signature by design. If a counter asks for an ID with a signature, bring a driver’s license or UMID too.' },
      ],
    },
    dti: {
      source: 'DTI Business Name Registration System (bnrs.dti.gov.ph)',
      intro: 'Look at these 4 parts of your certificate.',
      imageLabel: 'Sample DTI Certificate of Business Name Registration with 4 numbered parts to check',
      checks: [
        { title: 'Business name and scope', text: 'Your exact business name, and whether it covers your barangay, city, region or the whole country.' },
        { title: 'Business Name No.', text: 'Copy this number onto the Pasig application form and BIR Form 1901.' },
        { title: 'Valid from and to dates', text: 'The certificate is good for 5 years. Note when to renew.' },
        { title: 'QR code and ₱30 stamp tax line', text: 'This shows the certificate is genuine and the documentary stamp tax is already paid online.' },
      ],
    },
    cedula: {
      source: 'BIR Form 0016 and the Local Government Code (RA 7160)',
      intro: 'Look at these 4 parts of your cedula.',
      imageLabel: 'Sample cedula (Community Tax Certificate) with 4 numbered parts to check',
      note: 'This sample is the individual form, BIR Form 0016. Companies and partnerships use BIR Form 0017.',
      checks: [
        { title: 'Serial number', text: 'It starts with CCI and sits at the top right. This is your cedula number. Write it on forms and notarized contracts.' },
        { title: 'Year and date issued', text: 'It must be this year’s cedula. Last year’s will not be accepted when you claim your permit.' },
        { title: 'Place of issue', text: 'It should say Pasig City.' },
        { title: 'Signatures and thumbprint', text: 'Your signature, your right thumbprint and the Treasurer’s signature must all be filled in on your copy.' },
      ],
    },
    clearance: {
      source: 'the Pasig BPLD Citizen’s Charter and the Local Government Code (RA 7160)',
      intro: 'Check these before you leave the barangay hall. Each barangay prints its own format, so there is no single sample.',
      checks: [
        { title: 'Exact business name and address', text: 'Both must match your DTI or SEC certificate and your lease, or BPLD will hold your application.' },
        { title: 'Barangay dry seal', text: 'Check that the embossed seal is on the paper. BPLD counters reject unsealed copies.' },
        { title: 'Punong Barangay’s signature', text: 'It must be signed, not just printed with the captain’s name.' },
        { title: 'Expiry date', text: 'The clearance expires on December 31, even if you register mid-year. Renew it in January.' },
        { title: 'O.R. number and business plate', text: 'Keep the original and a photocopy for Step 5. Claim the business plate if your barangay gives one.' },
      ],
    },
    address: {
      source: 'the Pasig BPLD and CPDO requirements and BIR Form 1901',
      intro: 'What counts as proof of address depends on how you use your place.',
      checks: [
        { title: 'Same address everywhere', text: 'Unit, street and barangay must match your DTI certificate and Barangay Clearance.' },
        { title: 'Notarized', text: 'Pasig CPDO (Step 3) and BPLD (Step 5) need a notarized lease or Affidavit of No Rental, with the notary’s seal and the Doc., Page, Book and Series numbers.' },
        { title: 'Dates still valid', text: 'The lease must cover the current registration year. Expired contracts are rejected.' },
        { title: 'Right document for your setup', text: 'Renting: a notarized lease, plus the owner’s contract if you sub-lease. Owning: a TCT or Tax Declaration. Free use: a notarized Affidavit of No Rental with the owner’s ID.' },
        { title: 'Utility bills are only for BIR', text: 'A Meralco or Manila Water bill in your name helps at BIR Step 10A if your ID has no address. It will not replace a lease or title at Pasig City Hall.' },
      ],
    },
  } as Record<SampleKind, SampleContent>,
}

export const documentStrings: Record<Lang, typeof en> = {
  en,
  fil: {
    sourceFor: (name) => `Source ng ${name}`,
    checkedOn: (date) => `Na-check noong ${date}`,
    viewSource: 'Tingnan ang official source',
    newTab: ' (bubukas sa bagong tab)',
    downloadForm: 'I-download ang form (PDF)',
    forNameNewTab: (name) => ` para sa ${name} (bubukas sa bagong tab)`,
    saveError: 'Hindi ito na-save. Tingnan ang internet mo at subukan ulit.',
    doesntApplyLabel: 'Hindi para sa iyo:',
    itApplies: 'Para sa akin ito',
    doesntApplyQuestion: 'Hindi para sa akin?',
    doesntApplyAria: (name) => `${name}: hindi para sa akin?`,
    whyDoesntApply: 'Bakit hindi ito para sa iyo?',
    placeholder: 'Halimbawa: hindi bagong tayo ang puwesto ko.',
    saving: 'Sine-save…',
    saveDoesntApply: 'I-save, hindi para sa akin',
    cancel: 'Cancel',
    sourceLine: (name) => `Source: ${name}`,
    checkedParen: (date) => `(na-check noong ${date})`,
    alsoNeededIn: (steps) => `Kailangan din sa step ${listSteps(steps, 'at')}`,
    signInToAddPhoto: 'Mag-sign in para magdagdag ng picture',

    seeSample: 'Tingnan ang sample',
    whatToCheck: 'Ano ang titingnan',
    seeSampleAria: (name) => `Tingnan ang sample: ${name}`,
    whatToCheckAria: (name) => `Ano ang titingnan: ${name}`,
    closeDialog: 'Isara',
    sampleNote: 'Gawa-gawang halimbawa lang ito. Puwedeng medyo iba ang itsura ng sarili mong dokumento.',
    numbered: 'Ang gold na numero sa picture ay tugma sa listahan sa baba.',
    basedOn: (source) => `Batay sa ${source}, na-check noong Dis 2026`,

    allDocuments: 'Lahat ng dokumento',
    myRoadmap: 'Roadmap ko',
    readyOf: (ready, total) => `${ready} sa ${total} ang handa`,
    allReady: 'Kumpleto na',
    missing: (n) => `${n} pa ang kulang`,
    doesntApplyShort: 'Hindi para sa iyo',
    doesntApplyToYou: 'Hindi para sa iyo',
    optional: 'Optional',
    onlyForSome: 'Para lang sa ilang negosyo',
    plusOnlyForSome: (n) => `+${n} para lang sa ilang negosyo`,
    ready: 'Handa na',
    documentsReady: 'Mga handang dokumento',
    documentsReadyText: (ready, total) => `${ready} sa ${total} dokumento ang handa`,
    next: 'Susunod',
    comingUp: 'Mga susunod pa',
    done: 'Tapos na',
    openStep: (n) => `Buksan ang step ${n}`,
    stepLine: (n, name) => `Step ${n} ${name}`,
    stepDoneSr: (n, name, ready, total) => `Step ${n}, ${name}, tapos na, ${ready} sa ${total} ang handa`,
    loading: 'Hinahanap ang mga dokumento mo…',
    nothingYet: 'Wala pang dadalhin.',
    backToRoadmap: 'Balik sa roadmap ko',

    samples: {
      id: {
        source: 'PSA PhilSys PhilID design at LTO driver’s license charter',
        intro: 'Tingnan ang 4 na parte ng ID mo.',
        imageLabel: 'Sample na PhilID, harap at likod, may 4 na numbered na parte na titingnan',
        checks: [
          { title: 'Buong legal na pangalan', text: 'Dapat kapareho ito ng pangalan sa DTI, sa Pasig application at sa mga BIR form mo, kasama ang middle name at suffix.' },
          { title: 'Naka-print na address', text: 'Kailangan ng BIR ng ID na may address mo. Walang address ang passport.' },
          { title: 'Card number', text: 'Kopyahin ito nang eksakto kapag hinihingi ng form ang ID number mo.' },
          { title: 'Harap at likod', text: 'I-photocopy ang harap at likod, at huwag takpan ang QR code. Walang signature ang PhilID, sinadya iyon. Kung humingi ang counter ng ID na may signature, magdala rin ng driver’s license o UMID.' },
        ],
      },
      dti: {
        source: 'DTI Business Name Registration System (bnrs.dti.gov.ph)',
        intro: 'Tingnan ang 4 na parte ng certificate mo.',
        imageLabel: 'Sample na DTI Certificate of Business Name Registration, may 4 na numbered na parte na titingnan',
        checks: [
          { title: 'Business name at scope', text: 'Ang eksaktong business name mo, at kung saklaw nito ang barangay, city, region o buong bansa.' },
          { title: 'Business Name No.', text: 'Kopyahin ang numerong ito sa Pasig application form at sa BIR Form 1901.' },
          { title: 'Petsa ng simula at wakas', text: 'Limang taon ang bisa ng certificate. Tandaan kung kailan mo ito dapat i-renew.' },
          { title: 'QR code at ₱30 na stamp tax', text: 'Ipinapakita nito na totoo ang certificate at bayad na online ang documentary stamp tax.' },
        ],
      },
      cedula: {
        source: 'BIR Form 0016 at Local Government Code (RA 7160)',
        intro: 'Tingnan ang 4 na parte ng cedula mo.',
        imageLabel: 'Sample na cedula (Community Tax Certificate), may 4 na numbered na parte na titingnan',
        note: 'Ang sample na ito ay ang form para sa individual, ang BIR Form 0016. BIR Form 0017 ang gamit ng mga company at partnership.',
        checks: [
          { title: 'Serial number', text: 'Nagsisimula ito sa CCI at nasa kanang itaas. Ito ang cedula number mo. Isulat ito sa mga form at notarized na kontrata.' },
          { title: 'Taon at petsa ng pagkaloob', text: 'Dapat cedula ito ngayong taon. Hindi tatanggapin ang cedula noong nakaraang taon sa pagkuha ng permit.' },
          { title: 'Lugar ng pagkaloob', text: 'Dapat nakalagay ang Pasig City.' },
          { title: 'Mga signature at thumbprint', text: 'Dapat may signature mo, right thumbprint mo at signature ng Treasurer sa kopya mo.' },
        ],
      },
      clearance: {
        source: 'Pasig BPLD Citizen’s Charter at Local Government Code (RA 7160)',
        intro: 'I-check ang mga ito bago ka umalis sa barangay hall. Kanya-kanyang format ang bawat barangay, kaya walang iisang sample.',
        checks: [
          { title: 'Eksaktong business name at address', text: 'Dapat kapareho ng DTI o SEC certificate at lease mo ang dalawa, o hahawakan ng BPLD ang application mo.' },
          { title: 'Dry seal ng barangay', text: 'Tingnan kung may embossed na seal sa papel. Hindi tinatanggap ng BPLD counter ang walang seal.' },
          { title: 'Signature ng Punong Barangay', text: 'Dapat may pirma, hindi lang naka-print ang pangalan ng kapitan.' },
          { title: 'Expiry date', text: 'Mag-e-expire ang clearance sa December 31, kahit kalagitnaan ng taon ka nag-register. I-renew ito sa Enero.' },
          { title: 'O.R. number at business plate', text: 'Itabi ang original at isang photocopy para sa Step 5. Kunin ang business plate kung may ibinibigay ang barangay mo.' },
        ],
      },
      address: {
        source: 'Pasig BPLD at CPDO requirements at BIR Form 1901',
        intro: 'Depende sa paggamit mo ng puwesto kung ano ang tatanggapin na proof of address.',
        checks: [
          { title: 'Iisang address sa lahat', text: 'Dapat kapareho ng DTI certificate at Barangay Clearance mo ang unit, kalye at barangay.' },
          { title: 'Notarized', text: 'Kailangan ng Pasig CPDO (Step 3) at BPLD (Step 5) ng notarized na lease o Affidavit of No Rental, na may seal ng notaryo at mga numero ng Doc., Page, Book at Series.' },
          { title: 'Hindi pa expired', text: 'Dapat saklaw ng lease ang taon ng registration ngayon. Tinatanggihan ang expired na kontrata.' },
          { title: 'Tamang dokumento sa sitwasyon mo', text: 'Nangungupahan: notarized na lease, at kontrata ng may-ari kung sub-lease. May-ari: TCT o Tax Declaration. Libreng gamit: notarized na Affidavit of No Rental kasama ang ID ng may-ari.' },
          { title: 'Para sa BIR lang ang utility bill', text: 'Nakakatulong sa BIR Step 10A ang bill ng Meralco o Manila Water na nasa pangalan mo kung walang address ang ID mo. Hindi nito mapapalitan ang lease o title sa Pasig City Hall.' },
        ],
      },
    },
  },
}

export function formatDocDate(lang: Lang, iso: string): string {
  const dateStr = iso.includes('T') ? iso : `${iso}T00:00:00`
  return new Date(dateStr).toLocaleDateString(lang === 'fil' ? 'fil-PH' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}
