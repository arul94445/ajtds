import type { AnnouncementItem, FinancialYear24Q, FinancialYearForm16, QuarterId, School } from '../types';

export const QUARTER_META: Array<{
  id: QuarterId;
  period: string;
  dueDate: string;
}> = [
  { id: 'Q1', period: 'Apr–Jun', dueDate: 'July-31' },
  { id: 'Q2', period: 'Jul–Sep', dueDate: 'October-31' },
  { id: 'Q3', period: 'Oct–Dec', dueDate: 'January-31' },
  { id: 'Q4', period: 'Jan–Mar', dueDate: 'May-31' },
];

export const FY_24Q_LIST: FinancialYear24Q[] = ['FY 2026–27', 'FY 2025–26'];
export const FY_FORM16_LIST: FinancialYearForm16[] = ['FY 2026–27', 'FY 2025–26', 'FY 2024–25'];
export const FY_FORM16_USER_CARDS: FinancialYearForm16[] = ['FY 2024–25', 'FY 2025–26', 'FY 2026–27'];

export const DEFAULT_ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: 'ann-1',
    text: 'Available Form 16 Fy 2024-25',
    badge: 'Form 16',
    createdAt: '2026-04-01T00:00:00.000Z',
  },
  {
    id: 'ann-2',
    text: 'Available Form 16 Fy 2025-26',
    badge: 'Form 16',
    createdAt: '2026-04-02T00:00:00.000Z',
  },
  {
    id: 'ann-3',
    text: 'Q1 Last date July-31',
    createdAt: '2026-04-03T00:00:00.000Z',
  },
  {
    id: 'ann-4',
    text: 'Q2 Last date October-31',
    createdAt: '2026-04-04T00:00:00.000Z',
  },
  {
    id: 'ann-5',
    text: 'Q3 Last date January-31',
    createdAt: '2026-04-05T00:00:00.000Z',
  },
  {
    id: 'ann-6',
    text: 'Q4 Last date May-31',
    createdAt: '2026-04-06T00:00:00.000Z',
  },
];

// Strictly ONLY the 77 registered Tamil Nadu schools/offices (sorted A–Z).
// Each school's default initial password is its own 10-character TAN Number.
const RAW_SCHOOLS: Array<{ name: string; tan: string }> = [
  { name: 'ALAMBADI ADW', tan: 'CHEG10301E' },
  { name: 'AMMAPALAYAM GHSS', tan: 'CHEG04256A' },
  { name: 'ARUMBAVUR GHSS', tan: 'CHEG06733G' },
  { name: 'ASOOR GHS', tan: 'CHEG11894B' },
  { name: 'ATHIYUR GHS', tan: 'CHEH05073F' },
  { name: 'AVAINAGUDI', tan: 'CHEG10159C' },
  { name: 'CEO OFFICE PBLR', tan: 'CHEC07968C' },
  { name: 'CHETTIKULAM GHSS', tan: 'CHEG04282F' },
  { name: 'CHIDAMBARAM GHS', tan: 'CHEH03793G' },
  { name: 'DALAVOI GHSS', tan: 'CHEG09417C' },
  { name: 'DEEO Office Ariyalur', tan: 'CHED14201F' },
  { name: 'DEEO Officer Perambalur', tan: 'CHED14173F' },
  { name: 'DEO Office Matric Perambalur', tan: 'CHED14157D' },
  { name: 'DEVALUR', tan: 'CHEG09601E' },
  { name: 'ECHAMPATTI ADW', tan: 'CHEG14058C' },
  { name: 'ELAMBALUR GHSS', tan: 'CHEH05077C' },
  { name: 'GOUNDERPALAYAM GHS', tan: 'CHEG12269F' },
  { name: 'GOVINDAPURAM GHSS', tan: 'CHEG08692F' },
  { name: 'GUDALUR GHS', tan: 'CHEG11816A' },
  { name: 'IRUR GHS', tan: 'CHEG04235A' },
  { name: 'IVATHUKUDI GHSS', tan: 'CHEM14849C' },
  { name: 'KADUR GHS', tan: 'CHEH05071D' },
  { name: 'KALUDUR GHSS', tan: 'CHEH03820F' },
  { name: 'KARAI GHSS', tan: 'CHEG04404B' },
  { name: 'KARIYANUR GHS', tan: 'CHEH05082A' },
  { name: 'KARUGUDI GHS', tan: 'CHET11604F' },
  { name: 'Keelapalur Ariyalur', tan: 'CHEA06536F' },
  { name: 'KEELAPERAMBALUR GHSS', tan: 'CHEG04393E' },
  { name: 'KILUMATHUR GHS', tan: 'CHEH05072E' },
  { name: 'KILUMATHUR MODEL', tan: 'CHEM14751C' },
  { name: 'KOLATHUR GHS', tan: 'CHEG07905C' },
  { name: 'KOTTARAI GHS', tan: 'CHEG16567F' },
  { name: 'KUNNAM GHSS', tan: 'CHEG04397B' },
  { name: 'KUNNAM GIRLS GHSS', tan: 'CHEG07107C' },
  { name: 'KURUMBALUR GHS', tan: 'CHEG07096F' },
  { name: 'LABBAI BOYS', tan: 'CHEG04408F' },
  { name: 'LADAPURAM ADW', tan: 'CHEG12992A' },
  { name: 'LADAPURAM GHS', tan: 'CHEG04391C' },
  { name: 'MARUVATHUR GHSS', tan: 'CHEG04407E' },
  { name: 'MELAPULIYUR GHSS', tan: 'CHEG04236B' },
  { name: 'METTUPALAYAM GHS', tan: 'CHEH05086E' },
  { name: 'MULLUKURICHY GHSS', tan: 'CHEG07931A' },
  { name: 'MURUKKANKUDI GHS', tan: 'CHEH05093E' },
  { name: 'NANNAI GHS', tan: 'CHEG14115D' },
  { name: 'NERKUNAM GHSS', tan: 'CHEG06703E' },
  { name: 'OGALUR ADW', tan: 'CHEG14011E' },
  { name: 'OGALUR GHSS', tan: 'CHEG06676F' },
  { name: 'OTHIYAM GHS', tan: 'CHEG11896D' },
  { name: 'OTTIYAMPAKKAM', tan: 'CHEG23292D' },
  { name: 'PARAVAI GHS', tan: 'CHEG11802A' },
  { name: 'PASUMBALUR ADW', tan: 'CHEG13885E' },
  { name: 'PASUMBALUR GHSS', tan: 'CHEG07156C' },
  { name: 'PEELVADI GHS', tan: 'CHEG11800F' },
  { name: 'PERALI GHSS', tan: 'CHEG04289F' },
  { name: 'PERAMBALUR BEO I', tan: 'CHEA06564F' },
  { name: 'PERAMBALUR BEO II', tan: 'CHEA06552A' },
  { name: 'PERAMBALUR GHSS', tan: 'CHEG04254F' },
  { name: 'PERAMBALUR GIRLS HS', tan: 'CHEG16677D' },
  { name: 'PERIYAMMAPALAYAM GHS', tan: 'CHEG11847D' },
  { name: 'PERUVALAPUR GHSS', tan: 'CHEG06594A' },
  { name: 'RANJANKUDI GHSS', tan: 'CHEG09864B' },
  { name: 'S ADUTHURAI GHSS', tan: 'CHEG07374D' },
  { name: 'SANNASI NALLUR GHS', tan: 'CHEG10824C' },
  { name: 'SENGUNAM GHS', tan: 'CHEG11813E' },
  { name: 'SILLAKUDI GHS', tan: 'CHEH05076B' },
  { name: 'THAMBIRANPATTI GHS', tan: 'CHEH05102G' },
  { name: 'THERANI GHS', tan: 'CHEG15570C' },
  { name: 'THUNGAPURAM GHSS', tan: 'CHEG04436F' },
  { name: 'VARAGUR GHS', tan: 'CHEG11895C' },
  { name: 'VEERAGANUR GHSS', tan: 'CHEG05969F' },
  { name: 'VENBAVUR GHS', tan: 'CHEG07157D' },
  { name: 'VEPPANTHATTAI GHSS', tan: 'CHEG04237C' },
  { name: 'VEPPUR BEO I', tan: 'CHEA13900F' },
  { name: 'VEPPUR BEO II', tan: 'CHEA13313G' },
  { name: 'VETTAKUDI GHS', tan: 'CHEG15569B' },
  { name: 'ZAMIN ATHUR GHS', tan: 'CHEH05075A' },
  { name: 'ZAMIN PERAIYUR GHS', tan: 'CHEG11923C' },
];

export const SCHOOLS: School[] = [...RAW_SCHOOLS]
  .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }))
  .map((item, idx) => ({
    id: `school-${String(idx + 1).padStart(2, '0')}`,
    name: item.name,
    tan: item.tan,
  }));

export const HELPLINE_NUMBER = '9444 524 521';
export const ADMIN_DISPLAY_NAME = 'Arul';
