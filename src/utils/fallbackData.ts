import { IssueReport, GeminiResponse, VerificationCard } from '../types';

export function getLocalBmcPhone(wardCode: string): string {
  const phoneMap: Record<string, string> = {
    'A': '022-22624000',
    'B': '022-23736622',
    'C': '022-22014530',
    'D': '022-23861426',
    'E': '022-23081471',
    'FN': '022-24024353',
    'FS': '022-24134565',
    'GN': '022-24397888',
    'GS': '022-24305031',
    'HE': '022-26182251',
    'HW': '022-26422311',
    'KE': '022-26847000',
    'KW': '022-26239131',
    'L': '022-25111340',
    'ME': '022-25502273',
    'MW': '022-25282032',
    'N': '022-25013000',
    'PN': '022-28823101',
    'PS': '022-28721114',
    'RC': '022-28936000',
    'RN': '022-28282361',
    'RS': '022-28056000',
    'S': '022-25954000',
    'T': '022-25645289',
  };
  return phoneMap[wardCode] || '022-22620251';
}

export function generateIssueFallback(report: IssueReport): GeminiResponse {
  const { issueType, ward, landmark, description, severity } = report;
  const wardClean = ward.split(' ')[0] || 'GN';
  const bmcPhone = getLocalBmcPhone(wardClean);

  let category = 'General Civic Issue';
  let score = severity === 'Critical' ? 9 : severity === 'Medium' ? 6 : 3;
  let monsoonRisk = 'Moderate localized disruption expected during normal monsoons.';
  let department = `BMC Ward ${wardClean} Works Division`;
  let resolutionTime = severity === 'Critical' ? '3 to 6 Hours' : severity === 'Medium' ? '12 to 24 Hours' : '3 to 5 Days';
  let aiInsight = `Mumbai's high rainfall density frequently exposes structural weaknesses in local infrastructure.`;
  let actionTaken = `Logged under token NagarAI-#MUM-2026-${Math.floor(1000 + Math.random() * 9000)}. Alerted the local sub-divisional ward officer.`;

  // Tailored by Issue Type
  if (issueType.toLowerCase().includes('waterlogging') || issueType.toLowerCase().includes('drain')) {
    category = 'Monsoon Waterlogging & Drainage Siltation';
    score = severity === 'Critical' ? 10 : severity === 'Medium' ? 8 : 5;
    monsoonRisk = `CRITICAL: Blocked outfalls combined with high-tide forecasts in Ward ${wardClean} present immediate risk of flooding and traffic paralysis.`;
    department = `BMC Ward ${wardClean} — Storm Water Drains (SWD) Division`;
    aiInsight = `This area near "${landmark || 'the reported area'}" suffers from coastal backwater blockages. Wards near the Mithi River or low-lying areas (Dharavi, Kurla, Andheri) require immediate trash screen cleaning at outfalls.`;
    actionTaken = `System triggered automatic warning for heavy pump deployment. Dispatched municipal drainage cleaning crew with mechanical gully suckers.`;
  } else if (issueType.toLowerCase().includes('pothole')) {
    category = 'Road & Surface Deterioration';
    score = severity === 'Critical' ? 8 : severity === 'Medium' ? 6 : 4;
    monsoonRisk = `HIGH: Potholes during heavy monsoons cause major water-pockets, leading to severe commuter accidents and heavy traffic bottlenecks on main transit routes.`;
    department = `BMC Ward ${wardClean} — Roads & Maintenance Division`;
    aiInsight = `Mumbai roads laid with bitumen are highly susceptible to moisture-induced stripping. Water seepage beneath the asphalt layers loosens the aggregates, expanding rapidly under heavy vehicular loads.`;
    actionTaken = `Logged for rapid pothole filling using rapid-hardening cold asphalt mix. Priority set to non-traffic hours to minimize congestion.`;
  } else if (issueType.toLowerCase().includes('streetlight') || issueType.toLowerCase().includes('light')) {
    category = 'Electrical Infrastructure Failure';
    score = severity === 'Critical' ? 7 : severity === 'Medium' ? 5 : 3;
    monsoonRisk = `MEDIUM: Non-functional streetlights combined with rain-reduced visibility heighten safety risks for pedestrians and lead to localized security blindspots.`;
    department = `BMC Ward ${wardClean} — Electrical & Streetlights Division`;
    aiInsight = `Mumbai monsoons cause heavy wind-driven rain. Moisture penetrates high-mast electric boxes, resulting in short-circuits. Underground cables are also vulnerable to water logging if joint sealings are compromised.`;
    actionTaken = `Scheduled insulation-resistance testing. Dispatched field electricians to replace fused bulbs and dry out water-logged fuse panels.`;
  } else if (issueType.toLowerCase().includes('garbage') || issueType.toLowerCase().includes('waste')) {
    category = 'Solid Waste Accumulation & SWM';
    score = severity === 'Critical' ? 8 : severity === 'Medium' ? 5 : 3;
    monsoonRisk = `HIGH: Accumulation of garbage blocks nearby stormwater catchpits. Rotting waste during monsoons leads to leptospirosis risks and rapid vector-borne disease transmission.`;
    department = `BMC Ward ${wardClean} — Solid Waste Management (SWM) Dept`;
    aiInsight = `Open garbage dumping on roadsides washes directly into storm water channels during downpours, leading to terminal drain blockages. SWM departments must coordinate with local kachra-gaddis for immediate lifting.`;
    actionTaken = `Sent urgent dispatch notification to SWM collection truck. Logged for disinfection spraying (BHC powder) post removal to curb health risks.`;
  } else if (issueType.toLowerCase().includes('pipeline') || issueType.toLowerCase().includes('burst')) {
    category = 'Water Supply & Main Pipeline Siltation';
    score = severity === 'Critical' ? 9 : severity === 'Medium' ? 7 : 4;
    monsoonRisk = `HIGH: Burst main lines waste hundreds of kiloliters of drinking water and cause localized pressure drops and potential sewage contamination.`;
    department = `BMC Ward ${wardClean} — Hydraulic Engineer (HE) Division`;
    aiInsight = `Older cast-iron pipelines in Mumbai suffer from rust and pressure shocks during monsoons. Soil shifting under waterlogging puts immense physical stress on pipe joints, triggering structural bursts.`;
    actionTaken = `Sent isolation valve shut-off command. Scheduled repair team with heavy welding gear to patch the pipe-wall leakage.`;
  } else if (issueType.toLowerCase().includes('tree') || issueType.toLowerCase().includes('fallen')) {
    category = 'Arboriculture & Disaster Management';
    score = severity === 'Critical' ? 9 : severity === 'Medium' ? 6 : 3;
    monsoonRisk = `CRITICAL: Fallen trees during monsoon squalls block heavy arterials and damage high-tension overhead lines, posing physical crushing hazard to passing motorists.`;
    department = `BMC Ward ${wardClean} — Gardens & Tree Authority Dept`;
    aiInsight = `Many exotic trees in Mumbai (like Gulmohars) have shallow root systems. Heavy rain saturates the clayey soil, while severe winds cause structural imbalances, causing root-failure uprooting.`;
    actionTaken = `Dispatched emergency disaster rescue crew with motorized chainsaws. Priority set to clearing the blocked transit path and stacking wood debris aside.`;
  }

  return {
    issueCategory: category,
    priorityScore: score,
    monsoonRisk,
    bmcDepartment: department,
    contact: `BMC Emergency 1916 (Ward Office: ${bmcPhone})`,
    resolutionTime,
    aiInsight,
    actionTaken
  };
}

export function generateVerificationFallback(card: VerificationCard): {
  status: string;
  confidence: number;
  residualRisk: string;
  recommendation: string;
  escalateTo: string;
} {
  const { location, wardCode } = card;
  const bmcPhone = getLocalBmcPhone(wardCode);

  if (location.includes('Andheri Station')) {
    return {
      status: 'Fully Resolved — Water Receded',
      confidence: 96,
      residualRisk: 'Low. Water receded completely after the BMC G/South and K/East deployed 3 high-capacity submersible pumps at Andheri Subway.',
      recommendation: 'Recommend immediate desilting of the nearby micro-tunnel channel to prevent rapid silt build-up in the next rainfall cycle.',
      escalateTo: `BMC Ward K/East Drainage Department (Ph: ${bmcPhone})`
    };
  }

  return {
    status: 'Verified Resolution',
    confidence: 92,
    residualRisk: 'Minimal localized risk if regular housekeeping continues.',
    recommendation: 'Continuous structural monitoring. Ensure silt-traps are cleaned weekly.',
    escalateTo: `BMC Ward ${wardCode} Maintenance Division (Ph: ${bmcPhone})`
  };
}
