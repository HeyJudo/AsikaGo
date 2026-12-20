import type { Lang } from '../../lib/language.tsx'

const en = {
  // Intro (shop tiles)
  introTitle: "What's your business?",
  introSubtitle: 'Pick the closest one. You can change it later.',
  differentBusiness: 'My business is different',
  aboutOneMinutePasig: 'About 1 minute · Pasig City only',
  confirmBusiness: 'This is my business',
  selectedBusinessRegion: 'Selected business',

  // Stepper (RouteProgress)
  progressLabels: ['Name', 'Type', 'Category', 'Status', 'Review'] as readonly string[],
  progressAriaLabel: 'Progress',
  progressReview: 'Review',
  progressStepOf: (current: number, total: number) => `Step ${current} of ${total}`,

  // Shared controls & states
  next: 'Next',
  skipForNow: 'Skip for now',
  assessmentSrTitle: 'Business assessment',
  loadingForm: 'Loading form…',
  loadErrorTitle: "Couldn't load the form",
  loadErrorBody: 'Something went wrong while fetching form data.',
  retry: 'Retry',

  // Validation messages (English matches US-001-BE-03)
  errorBusinessType: 'Please choose a business type.',
  errorCategoryId: 'Please choose a business category.',
  errorRegistrationStatus: 'Please tell us where you are in the process.',
  errorBusinessName: 'Business name must be 100 characters or less.',

  // Describe step (Seth's step; strings translated without changing behavior)
  describeTitle: 'Tell us about your business.',
  describeOptionalBadge: 'Optional · saves you time',
  describeSkip: "Skip, I'll choose myself",
  describeHelpWithMic:
    "Write or say it in your own words, in English, Tagalog, or Taglish. We'll use it to fill in your business type and category. You can change them after.",
  describeHelpNoMic:
    "Write it in your own words, in English, Tagalog, or Taglish. We'll use it to fill in your business type and category. You can change them after.",
  describeGoodLabel: 'A good description says:',
  describeGoodSell: 'What you sell or do',
  describeGoodOwner: 'Who owns it',
  describeFieldLabel: 'What does your business do, and who owns it?',
  describePlaceholder: 'e.g. Nagtitinda ako ng lutong ulam sa harap ng bahay namin. Ako lang ang may-ari.',
  describeRecording: 'Recording…',
  describeClockOf: (clock: string) => `${clock} of 1:00`,
  describeStop: 'Stop',
  describeWritingTitle: 'Writing down what you said…',
  describeTakesSeconds: 'This takes a few seconds.',
  describeMicPermission: 'Waiting for mic permission…',
  describeSpeakAgain: 'Speak again',
  describeSpeakInstead: 'Speak instead',
  describeSrRecording: 'Recording. Tap Stop when you’re done.',
  describeSrWriting: 'Writing down what you said.',
  describeSrAdded: 'Added what you said to the box.',
  describePrivacy:
    'AI uses your description to suggest answers. We don’t add it to your business profile or save your recording.',
  describeEmptyError: 'Write a few words about your business, or skip this.',
  describeUnclear:
    "We couldn't tell your business type or category from that. Add what you sell and who owns it, or skip.",
  describeReadingTitle: 'Reading what you wrote…',
  describeSubmit: 'Fill in my answers',

  // Describe mic notices
  micUnavailable: 'We couldn’t write down what you said, so you can type instead.',
  micDailyLimit: 'You’ve used the mic a lot today, so you can type instead.',
  micRateLimit: 'Please try the mic again later. You can still type.',
  micBlocked: 'Your mic is blocked, so you can type instead.',
  micNotFound: 'We couldn’t find a mic, so you can type instead.',
  micNoSpeech: 'We didn’t hear anything. Try speaking again or type instead.',
  micReview: 'Check what we wrote down. You can fix it before you continue.',
  micNoRoom: 'There isn’t room for more. Shorten the text and try again.',
  micPartialFit: 'Only part of what you said fit within 1,000 characters.',

  // Suggestion banners (Type & Category)
  suggestedTag: 'Suggested',
  suggestedBannerStrong: 'Suggested from your description.',
  suggestedBannerRest: 'You can change it.',
  suggestionFallback: "We couldn't tell from your description. Please choose below.",
  notSureAnswerOne: 'Not sure? Answer one question',

  // Name step
  nameTitle: "What's your business called?",
  nameHelp: "You can use your own name if you haven't picked one yet. This won't be your official registered name.",
  nameAriaLabel: 'Business name (optional)',
  namePlaceholder: "e.g. Maria's Karinderya, Juan's Bakery…",

  // Type step (option names stay English per docs/translation-guide.md §2)
  typeTitle: 'What type of business is it?',
  typeHelp: 'Choose the structure that best fits how you run your business.',
  typeGroupLabel: 'Business type',
  typeDescriptions: {
    'Sole Proprietorship': 'You own the business alone. Most small businesses and sari-sari stores start here.',
    Partnership: 'Two or more people run the business together and share profits and responsibilities.',
    Corporation: 'A separate legal entity owned by shareholders. Common for larger or investor-backed businesses.',
    'One Person Corporation':
      'Like a corporation, but owned by a single person. Gives you limited liability without needing co-founders.',
  } as Record<string, string>,
  notSureTitle: 'Not sure',
  notSureDescription: "Answer one question and we'll help you pick.",

  // NotSureHelper
  helperQuestionLead: 'Ikaw lang ba ang ',
  helperQuestionEnd: 'may-ari?',
  helperQuestionSub: 'Are you the only owner?',
  helperYes: 'Yes',
  helperNo: 'No',
  helperYesTitle: 'Sole Proprietorship fits you',
  helperYesReason:
    'You own the business alone. You register your business name online with DTI (Department of Trade and Industry).',
  helperPickedNote: 'We picked it for you above. You can still choose another type.',
  helperAlsoOneOwner: 'Also for one owner:',
  helperOpc:
    "A One Person Corporation (OPC) also has one owner and registers with SEC (Securities and Exchange Commission). It keeps your own money and property safe from the business's debts, as long as you keep the two separate.",
  helperPartnership:
    'Two or more people put in money or property and share the profits. You register it with SEC (Securities and Exchange Commission).',
  helperCorporation:
    'The business counts as its own "person" under the law, and its owners each hold shares (parts of the business). You also register it with SEC.',
  helperChooseAbove: 'Choose one of them from the list above. You can still pick any type.',

  // Category step (category names stay English per docs/translation-guide.md §2)
  categoryTitle: 'What does your business do?',
  categoryHelp:
    'Pick the category that best describes what your business does. This helps us find the right permits for you.',
  categoryGroupLabel: 'Business category',

  // Status step
  statusTitle: 'Where are you in the process?',
  statusHelp: 'Already done some steps? You can mark them as done on your roadmap.',
  statusGroupLabel: 'Registration status',
  statusPlanningLabel: "Planning — I haven't started yet",
  statusPlanningDescription: 'I want to know what I need before I begin.',
  statusStartedLabel: "Started — I've done some papers already",
  statusStartedDescription: "For example, I've registered my business name or got my barangay clearance.",

  // Review step
  reviewTitle: "Here's your route.",
  reviewSubtitle: 'Check your answers before we build your roadmap.',
  reviewBusinessName: 'Business name',
  reviewNotSet: 'Not set (optional)',
  reviewBusinessType: 'Business type',
  reviewCategory: 'Category',
  reviewCity: 'City',
  reviewCityValue: 'Pasig City',
  reviewStatus: 'Status',
  edit: 'Edit',
  editFieldAria: (label: string) => `Edit ${label.toLowerCase()}`,
  saving: 'Saving…',
  saveAndContinue: 'Save and continue',
  saveErrorTitle: "We couldn't save your answers.",
  saveErrorBody: "Something went wrong on our end. Your answers are still here — don't refresh the page.",
  tryAgain: 'Try again',
  reviewPasigStrong: 'Pasig City only',
  reviewPasigRest: ' for now. You can change your answers later.',
  cancel: 'Cancel',
  updateRoadmap: 'Update roadmap',

  // Roadmap change confirmation dialog
  roadmapChangeTitle: 'Update your roadmap?',
  roadmapChangeBoth: (type: string, category: string) =>
    `Changing your business type and category will update your roadmap for a ${type} (${category}) business.`,
  roadmapChangeType: (from: string, to: string) =>
    `Changing your business type from ${from} to ${to} will update your roadmap.`,
  roadmapChangeCategory: (from: string, to: string) =>
    `Changing your category from ${from} to ${to} will update your roadmap.`,
  roadmapChangeFallbackCategory: 'your new category',
  roadmapChangePoints: [
    'Steps in both roadmaps keep their done status.',
    'Document checks on removed steps are hidden.',
    'Any new steps start as not started.',
  ] as readonly string[],
}

export type AssessmentStrings = typeof en

export const assessmentStrings: Record<Lang, AssessmentStrings> = {
  en,
  fil: {
    // Intro (shop tiles)
    introTitle: "Ano'ng negosyo mo?",
    introSubtitle: 'Pumili ng pinakamalapit. Puwede mo itong baguhin mamaya.',
    differentBusiness: 'Iba ang negosyo ko',
    aboutOneMinutePasig: 'Mga 1 minuto · Pasig City lang',
    confirmBusiness: 'Ito ang negosyo ko',
    selectedBusinessRegion: 'Napiling negosyo',

    // Stepper (RouteProgress)
    progressLabels: ['Pangalan', 'Uri', 'Kategorya', 'Status', 'I-check'],
    progressAriaLabel: 'Progress',
    progressReview: 'I-check',
    progressStepOf: (current: number, total: number) => `Step ${current} ng ${total}`,

    // Shared controls & states
    next: 'Next',
    skipForNow: 'Laktawan muna',
    assessmentSrTitle: 'Assessment ng negosyo',
    loadingForm: 'Naglo-load ang form…',
    loadErrorTitle: 'Hindi ma-load ang form',
    loadErrorBody: 'Nagkaproblema sa pag-load ng form. Tingnan ang internet mo at subukan ulit.',
    retry: 'Subukan ulit',

    // Validation messages
    errorBusinessType: 'Pumili ng uri ng negosyo.',
    errorCategoryId: 'Pumili ng kategorya ng negosyo.',
    errorRegistrationStatus: 'Sabihin kung nasaan ka na sa proseso.',
    errorBusinessName: 'Hanggang 100 characters lang ang pangalan ng negosyo.',

    // Describe step
    describeTitle: 'Ikuwento ang negosyo mo.',
    describeOptionalBadge: 'Optional · mas mabilis',
    describeSkip: 'Laktawan, ako na lang ang pipili',
    describeHelpWithMic:
      'Isulat o sabihin sa sarili mong salita, sa English, Tagalog, o Taglish. Gagamitin namin ito para punan ang uri at kategorya ng negosyo mo. Puwede mo itong baguhin pagkatapos.',
    describeHelpNoMic:
      'Isulat sa sarili mong salita, sa English, Tagalog, o Taglish. Gagamitin namin ito para punan ang uri at kategorya ng negosyo mo. Puwede mo itong baguhin pagkatapos.',
    describeGoodLabel: 'Mas okay kung kasama ito:',
    describeGoodSell: 'Ano ang tinitinda o serbisyo mo',
    describeGoodOwner: 'Sino ang may-ari',
    describeFieldLabel: 'Ano ang ginagawa ng negosyo mo, at sino ang may-ari?',
    describePlaceholder: 'hal. Nagtitinda ako ng lutong ulam sa harap ng bahay namin. Ako lang ang may-ari.',
    describeRecording: 'Nire-record…',
    describeClockOf: (clock: string) => `${clock} sa 1:00`,
    describeStop: 'Stop',
    describeWritingTitle: 'Sinusulat ang sinabi mo…',
    describeTakesSeconds: 'Ilang segundo lang ito.',
    describeMicPermission: 'Hinihintay ang mic permission…',
    describeSpeakAgain: 'Magsalita ulit',
    describeSpeakInstead: 'Magsalita na lang',
    describeSrRecording: 'Nire-record. Pindutin ang Stop kapag tapos ka na.',
    describeSrWriting: 'Sinusulat ang sinabi mo.',
    describeSrAdded: 'Naidagdag na sa box ang sinabi mo.',
    describePrivacy:
      'Ginagamit ng AI ang sinulat mo para mag-suggest ng sagot. Hindi namin ito nilalagay sa business profile mo at hindi namin sine-save ang recording mo.',
    describeEmptyError: 'Magsulat ng ilang salita tungkol sa negosyo mo, o laktawan muna ito.',
    describeUnclear:
      'Hindi namin makuha ang uri o kategorya ng negosyo mo mula doon. Idagdag kung ano ang tinitinda mo at sino ang may-ari, o laktawan muna.',
    describeReadingTitle: 'Binabasa ang sinulat mo…',
    describeSubmit: 'Punan ang mga sagot ko',

    // Describe mic notices
    micUnavailable: 'Hindi namin naisulat ang sinabi mo, kaya mag-type ka na lang muna.',
    micDailyLimit: 'Naabot mo na ang mic limit ngayong araw, kaya mag-type ka na lang muna.',
    micRateLimit: 'Subukan ulit ang mic mamaya. Puwede ka pa ring mag-type.',
    micBlocked: 'Naka-block ang mic mo, kaya mag-type ka na lang muna.',
    micNotFound: 'Walang mahanap na mic, kaya mag-type ka na lang muna.',
    micNoSpeech: 'Wala kaming narinig. Magsalita ulit o mag-type na lang.',
    micReview: 'Tingnan ang naisulat namin. Puwede mo itong ayusin bago magpatuloy.',
    micNoRoom: 'Puno na ang kahon. Paikliin muna ang sinulat mo at subukan ulit.',
    micPartialFit: 'Bahagi lang ng sinabi mo ang kasya sa 1,000 characters.',

    // Suggestion banners
    suggestedTag: 'Suggested',
    suggestedBannerStrong: 'Suggested mula sa sinulat mo.',
    suggestedBannerRest: 'Puwede mo itong baguhin.',
    suggestionFallback: 'Hindi namin makuha mula sa sinulat mo. Pumili na lang sa baba.',
    notSureAnswerOne: 'Hindi sigurado? Sagutin ang isang tanong',

    // Name step
    nameTitle: "Ano'ng pangalan ng negosyo mo?",
    nameHelp:
      'Puwede mong gamitin ang sarili mong pangalan kung wala ka pang napipili. Hindi ito ang opisyal na business name mo.',
    nameAriaLabel: 'Pangalan ng negosyo (optional)',
    namePlaceholder: "hal. Maria's Karinderya, Juan's Bakery…",

    // Type step
    typeTitle: 'Anong uri ng negosyo ito?',
    typeHelp: 'Piliin ang pinakabagay sa pagpapatakbo ng negosyo mo.',
    typeGroupLabel: 'Uri ng negosyo',
    typeDescriptions: {
      'Sole Proprietorship':
        'Ikaw lang ang may-ari ng negosyo. Dito nagsisimula ang karamihan sa maliliit na negosyo at sari-sari store.',
      Partnership:
        'Dalawa o higit pa ang magkasamang nagpapatakbo ng negosyo at naghahati sa kita at responsibilidad.',
      Corporation:
        'Hiwalay na legal entity na pag-aari ng mga shareholder. Karaniwan sa mas malalaking negosyo o may investor.',
      'One Person Corporation':
        'Parang corporation pero iisa lang ang may-ari. May proteksyon sa personal na ari-arian kahit walang kasosyo.',
    },
    notSureTitle: 'Hindi sigurado',
    notSureDescription: 'Sagutin ang isang tanong at tutulungan ka naming pumili.',

    // NotSureHelper
    helperQuestionLead: 'Ikaw lang ba ang ',
    helperQuestionEnd: 'may-ari?',
    helperQuestionSub: '',
    helperYes: 'Oo',
    helperNo: 'Hindi',
    helperYesTitle: 'Bagay sa iyo ang Sole Proprietorship',
    helperYesReason:
      'Ikaw lang ang may-ari ng negosyo. I-register mo ang business name mo online sa DTI (Department of Trade and Industry).',
    helperPickedNote: 'Pinili na namin ito para sa iyo sa taas. Puwede ka pa ring pumili ng ibang uri.',
    helperAlsoOneOwner: 'Para rin sa iisang may-ari:',
    helperOpc:
      'Isa lang din ang may-ari sa One Person Corporation (OPC), at sa SEC (Securities and Exchange Commission) ito nire-register. Hiwalay ang sarili mong pera at ari-arian sa utang ng negosyo basta hindi pinaghahalo.',
    helperPartnership:
      'Dalawa o higit pa ang naglalagay ng puhunan o ari-arian at naghahati sa kita. Sa SEC (Securities and Exchange Commission) ito nire-register.',
    helperCorporation:
      'Itinuturing na hiwalay na "tao" ang negosyo sa batas, at may hawak na shares ang bawat may-ari. Sa SEC din ito nire-register.',
    helperChooseAbove: 'Pumili ng isa sa listahan sa taas. Puwede ka pa ring pumili ng kahit anong uri.',

    // Category step
    categoryTitle: 'Ano ang ginagawa ng negosyo mo?',
    categoryHelp:
      'Piliin ang kategoryang pinakabagay sa negosyo mo. Makakatulong ito para mahanap ang tamang permits para sa iyo.',
    categoryGroupLabel: 'Kategorya ng negosyo',

    // Status step
    statusTitle: 'Nasaan ka na sa proseso?',
    statusHelp: 'May natapos ka na bang step? Puwede mo itong i-mark na tapos sa roadmap mo.',
    statusGroupLabel: 'Status',
    statusPlanningLabel: 'Nagpaplano pa: hindi pa ako nagsisimula',
    statusPlanningDescription: 'Gusto kong malaman ang mga kailangan bago magsimula.',
    statusStartedLabel: 'Nasimulan na: may naayos na akong ilang papeles',
    statusStartedDescription:
      'Halimbawa, nakapag-register na ng business name o nakakuha na ng barangay clearance.',

    // Review step
    reviewTitle: 'Heto ang ruta mo.',
    reviewSubtitle: 'Tingnan muna ang mga sagot mo bago namin buuin ang roadmap mo.',
    reviewBusinessName: 'Pangalan ng negosyo',
    reviewNotSet: 'Wala pa (optional)',
    reviewBusinessType: 'Uri ng negosyo',
    reviewCategory: 'Kategorya',
    reviewCity: 'Lungsod',
    reviewCityValue: 'Pasig City',
    reviewStatus: 'Status',
    edit: 'I-edit',
    editFieldAria: (label: string) => `I-edit ang ${label.toLowerCase()}`,
    saving: 'Sine-save…',
    saveAndContinue: 'I-save at magpatuloy',
    saveErrorTitle: 'Hindi na-save ang mga sagot mo.',
    saveErrorBody: 'Nagkaproblema sa aming side. Nandito pa ang mga sagot mo — huwag i-refresh ang page.',
    tryAgain: 'Subukan ulit',
    reviewPasigStrong: 'Pasig City lang',
    reviewPasigRest: ' muna sa ngayon. Puwede mong baguhin ang mga sagot mo mamaya.',
    cancel: 'Cancel',
    updateRoadmap: 'I-update ang roadmap',

    // Roadmap change confirmation dialog
    roadmapChangeTitle: 'I-update ang roadmap mo?',
    roadmapChangeBoth: (type: string, category: string) =>
      `Kapag binago ang uri at kategorya ng negosyo mo, maa-update ang roadmap mo para sa ${type} (${category}).`,
    roadmapChangeType: (from: string, to: string) =>
      `Kapag binago ang uri ng negosyo mo mula ${from} papuntang ${to}, maa-update ang roadmap mo.`,
    roadmapChangeCategory: (from: string, to: string) =>
      `Kapag binago ang kategorya mo mula ${from} papuntang ${to}, maa-update ang roadmap mo.`,
    roadmapChangeFallbackCategory: 'bagong kategorya mo',
    roadmapChangePoints: [
      'Mananatiling tapos ang mga step na nasa parehong roadmap.',
      'Itatago ang mga check sa dokumento ng mga natanggal na step.',
      'Magsisimula nang hindi pa tapos ang mga bagong step.',
    ],
  },
}
