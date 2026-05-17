export const t = {
  appName: 'SafeDocs Portal',
  appTagline: 'Säker dokumenthantering för socialtjänsten',

  nav: {
    dashboard: 'Startsida',
    pdfTools: 'PDF-verktyg',
    convertTools: 'Konvertering',
    securityTools: 'Säkerhetsverktyg',
    ocr: 'OCR-igenkänning',
    systemStatus: 'Systemstatus',
    adminPanel: 'Administratör',
    settings: 'Inställningar',
    about: 'Om systemet',
    privacy: 'Integritet & Säkerhet',
  },

  tools: {
    merge: { title: 'Sammanfoga PDF', description: 'Kombinera flera PDF-dokument till ett' },
    split: { title: 'Dela PDF', description: 'Extrahera sidor eller intervall från ett dokument' },
    compress: { title: 'Komprimera PDF', description: 'Minska filstorleken med kontrollerad kvalité' },
    rotate: { title: 'Rotera sidor', description: 'Rotera enskilda sidor eller hela dokumentet' },
    deletePages: { title: 'Ta bort sidor', description: 'Radera valda sidor permanent' },
    reorderPages: { title: 'Sortera sidor', description: 'Ändra sidordning via drag-och-släpp' },
    watermark: { title: 'Lägg till vattenstamp el', description: 'Infoga genomskinlig text på alla sidor' },
    pageNumbers: { title: 'Sidnummrering', description: 'Lägg automatiskt till sidnummer' },
    protect: { title: 'Lösenordsskydda', description: 'Kryptera dokument med AES-256' },
    unlock: { title: 'Ta bort lösenord', description: 'Dekryptera med giltig nyckel' },
    redact: { title: 'Permanent redigering', description: 'Radera textlager kryptografiskt via Ghostscript' },
    sign: { title: 'Signera PDF', description: 'Rita och placera digital signatur' },
    extractImages: { title: 'Extrahera bilder', description: 'Hämta ut alla bilder från dokumentet' },
    ocr: { title: 'OCR-tolkning', description: 'Igenkänn svensk text med lokal Tesseract' },
  },

  convert: {
    officeToPdf: { title: 'Office → PDF', description: 'Konvertera Word, Excel och PowerPoint till PDF' },
    imageToPdf: { title: 'Bild → PDF', description: 'Konvertera JPG, PNG, TIFF till PDF-dokument' },
    pdfToImages: { title: 'PDF → Bilder', description: 'Exportera varje sida som PNG eller JPG' },
    imageFormat: { title: 'Bildkonvertering', description: 'Konvertera mellan PNG, JPG och WebP' },
  },

  upload: {
    dropzone: 'Dra och släpp filer här',
    or: 'eller',
    browse: 'Välj filer',
    maxSize: 'Max 200 MB per fil',
    accepted: 'Accepterade format',
    processing: 'Bearbetar...',
    done: 'Klart!',
    error: 'Ett fel uppstod',
  },

  actions: {
    process: 'Behandla',
    download: 'Hämta resultat',
    clear: 'Rensa',
    cancel: 'Avbryt',
    confirm: 'Bekräfta',
    close: 'Stäng',
    add: 'Lägg till',
    remove: 'Ta bort',
    save: 'Spara',
  },

  status: {
    idle: 'Väntar',
    validating: 'Validerar',
    ready: 'Klar',
    processing: 'Bearbetar',
    done: 'Färdig',
    error: 'Fel',
  },

  errors: {
    fileTooLarge: 'Filen överskrider maximal storlek (200 MB)',
    unsupportedType: 'Filtypen stöds ej',
    invalidPdf: 'Ogiltigt eller skadat PDF-dokument',
    networkError: 'Nätverksfel. Kontrollera anslutningen.',
    serverError: 'Serverfel. Försök igen.',
    noFilesSelected: 'Inga filer valda',
    securityAlert: 'Säkerhetsvarning: Filen avvisades av validatorn',
  },

  security: {
    banner: 'Alla dokument behandlas lokalt. Ingen data lämnar servern.',
    gdpr: 'GDPR-kompatibel · OSL-kompatibel · Nollförtroende arkitektur',
    tmpfs: 'Filer existerar endast i RAM-disk (tmpfs) — ingen diskpersistens',
    shredding: 'Kryptografisk förstöring av filer efter bearbetning',
  },

  dashboard: {
    title: 'Välkommen till SafeDocs Portal',
    subtitle: 'Säker, lokal dokumentbehandling för Socialtjänsten',
    recentActivity: 'Senaste aktivitet',
    systemHealth: 'Systemhälsa',
    noActivity: 'Ingen aktivitet registrerad ännu.',
  },

  admin: {
    title: 'Systemadministration',
    queue: 'Aktiv processerkö',
    auditLog: 'Granskningslogg',
    storage: 'RAM-diskstatus',
    memoryUsage: 'Minnesåtgång',
    uptime: 'Drifttid',
    clearQueue: 'Töm kö',
  },

  settings: {
    title: 'Inställningar',
    theme: 'Tema',
    themeLight: 'Ljust',
    themeDark: 'Mörkt',
    themeSystem: 'Följ systemet',
    language: 'Språk',
    compression: 'Standardkomprimering',
    watermarkDefault: 'Standardvattenstempel',
  },
} as const;
