export type Page = 'map' | 'report' | 'before-after' | 'dashboard' | 'annual-report';

export interface WardPin {
  id: string;
  name: string;
  wardCode: string;
  riskLevel: 'Critical' | 'Medium' | 'Low';
  riskPercentage: number;
  issueType: 'flood' | 'pothole' | 'lights' | 'garbage' | 'water';
  x: number;
  y: number;
  description: string;
}

export interface IssueReport {
  issueType: string;
  ward: string;
  landmark: string;
  description: string;
  photoUrl: string | null;
  severity: 'Critical' | 'Medium' | 'Low';
  reporterName?: string;
}

export interface GeminiResponse {
  issueCategory: string;
  priorityScore: number; // out of 10
  monsoonRisk: string;
  bmcDepartment: string;
  contact: string;
  resolutionTime: string;
  aiInsight: string;
  actionTaken: string;
}

export interface VerificationCard {
  id: string;
  title: string;
  location: string;
  wardCode: string;
  beforeEmoji: string;
  beforeDesc: string;
  afterEmoji: string;
  afterDesc: string;
  beforeImg?: string;
  afterImg?: string;
  status: 'Verified' | 'Pending' | 'Incomplete';
  isAiVerified?: boolean;
  aiValidationResult?: {
    status: string;
    confidence: number;
    residualRisk: string;
    recommendation: string;
    escalateTo: string;
  };
}

export interface RecentReport {
  id: string;
  issueType: string;
  wardCode: string;
  landmark: string;
  bmcDept: string;
  aiInsight: string;
  status: 'Critical' | 'Verified' | 'Pending' | 'Resolved';
  upvotes: number;
  timestamp: string;
  severity?: 'Critical' | 'High' | 'Medium' | 'Low';
  photoBase64?: string;
  afterPhotoBase64?: string;
  verificationNote?: string;
  lat?: number;
  lng?: number;
}

export const MUMBAI_WARDS = [
  { code: 'A', name: 'A Ward (Colaba, Fort)' },
  { code: 'B', name: 'B Ward (Sandhurst Road)' },
  { code: 'C', name: 'C Ward (Marine Lines)' },
  { code: 'D', name: 'D Ward (Malabar Hill, Grant Road)' },
  { code: 'E', name: 'E Ward (Byculla)' },
  { code: 'FN', name: 'F/North Ward (Sion, Matunga)' },
  { code: 'FS', name: 'F/South Ward (Parel, Sewri)' },
  { code: 'GN', name: 'G/North Ward (Dharavi, Dadar)' },
  { code: 'GS', name: 'G/South Ward (Worli, Prabhadevi)' },
  { code: 'HE', name: 'H/East Ward (Bandra East, Santacruz)' },
  { code: 'HW', name: 'H/West Ward (Bandra West, Khar)' },
  { code: 'KE', name: 'K/East Ward (Andheri East, Jogeshwari)' },
  { code: 'KW', name: 'K/West Ward (Andheri West, Juhu)' },
  { code: 'L', name: 'L Ward (Kurla, Sakinaka)' },
  { code: 'ME', name: 'M/East Ward (Govandi, Mankhurd)' },
  { code: 'MW', name: 'M/West Ward (Chembur)' },
  { code: 'N', name: 'N Ward (Ghatkopar)' },
  { code: 'PN', name: 'P/North Ward (Malad, Marve)' },
  { code: 'PS', name: 'P/South Ward (Goregaon)' },
  { code: 'RC', name: 'R/Central Ward (Borivali)' },
  { code: 'RN', name: 'R/North Ward (Dahisar)' },
  { code: 'RS', name: 'R/South Ward (Kandivali)' },
  { code: 'S', name: 'S Ward (Vikhroli, Bhandup)' },
  { code: 'T', name: 'T Ward (Mulund)' }
];

export const MAP_PINS: WardPin[] = [
  {
    id: 'dharavi',
    name: 'Dharavi',
    wardCode: 'GN',
    riskLevel: 'Critical',
    riskPercentage: 94,
    issueType: 'flood',
    x: 230,
    y: 600,
    description: 'Severe backflow waterlogging from Mithi River during high tide.'
  },
  {
    id: 'andheri-east',
    name: 'Andheri East',
    wardCode: 'KE',
    riskLevel: 'Critical',
    riskPercentage: 89,
    issueType: 'flood',
    x: 230,
    y: 400,
    description: 'Waterlogging hotspot near subway and metro constructions.'
  },
  {
    id: 'andheri-west',
    name: 'Andheri West',
    wardCode: 'KW',
    riskLevel: 'Critical',
    riskPercentage: 82,
    issueType: 'flood',
    x: 130,
    y: 410,
    description: 'Low-lying water logging near SV road and Lokhandwala.'
  },
  {
    id: 'kurla',
    name: 'Kurla',
    wardCode: 'L',
    riskLevel: 'Critical',
    riskPercentage: 78,
    issueType: 'pothole',
    x: 310,
    y: 470,
    description: 'Deep potholes on LBS Marg disrupting peak hour traffic.'
  },
  {
    id: 'chembur',
    name: 'Chembur',
    wardCode: 'MW',
    riskLevel: 'Medium',
    riskPercentage: 62,
    issueType: 'lights',
    x: 340,
    y: 530,
    description: 'Non-functional streetlights on Eastern Express Highway stretches.'
  },
  {
    id: 'bandra-west',
    name: 'Bandra West',
    wardCode: 'HW',
    riskLevel: 'Medium',
    riskPercentage: 58,
    issueType: 'pothole',
    x: 140,
    y: 520,
    description: 'Pothole clusters along Carter Road and Linking Road.'
  },
  {
    id: 'worli',
    name: 'Worli',
    wardCode: 'GS',
    riskLevel: 'Medium',
    riskPercentage: 55,
    issueType: 'flood',
    x: 160,
    y: 660,
    description: 'Coastal sea-water backflow near Worli Sea Face promenade.'
  },
  {
    id: 'vikhroli',
    name: 'Vikhroli',
    wardCode: 'S',
    riskLevel: 'Medium',
    riskPercentage: 48,
    issueType: 'pothole',
    x: 340,
    y: 340,
    description: 'Potholes forming near JVLR connection junction.'
  },
  {
    id: 'goregaon',
    name: 'Goregaon',
    wardCode: 'PS',
    riskLevel: 'Medium',
    riskPercentage: 44,
    issueType: 'garbage',
    x: 150,
    y: 320,
    description: 'Garbage accumulation near Western Express Highway entrances.'
  },
  {
    id: 'malad',
    name: 'Malad',
    wardCode: 'PN',
    riskLevel: 'Medium',
    riskPercentage: 41,
    issueType: 'garbage',
    x: 140,
    y: 250,
    description: 'Unmanaged solid waste near Link Road Malad.'
  },
  {
    id: 'mulund',
    name: 'Mulund',
    wardCode: 'T',
    riskLevel: 'Low',
    riskPercentage: 22,
    issueType: 'flood',
    x: 350,
    y: 130,
    description: 'Minor waterlogging near railway lines; regular drainage clearing done.'
  },
  {
    id: 'borivali',
    name: 'Borivali',
    wardCode: 'RC',
    riskLevel: 'Low',
    riskPercentage: 18,
    issueType: 'garbage',
    x: 150,
    y: 150,
    description: 'Clean wards near SGNP boundary; high citizen reporting awareness.'
  },
  {
    id: 'sion-water',
    name: 'Sion Water',
    wardCode: 'FN',
    riskLevel: 'Critical',
    riskPercentage: 81,
    issueType: 'water',
    x: 260,
    y: 575,
    description: 'Pipeline contamination and irregular supply timings reporting daily.'
  },
  {
    id: 'bandra-east-water',
    name: 'Bandra East Water',
    wardCode: 'HE',
    riskLevel: 'Medium',
    riskPercentage: 65,
    issueType: 'water',
    x: 215,
    y: 510,
    description: 'Low water pressure and frequent supply shortages in Shastri Nagar.'
  }
];
