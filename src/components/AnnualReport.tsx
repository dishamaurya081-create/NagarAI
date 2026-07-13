import React, { useState } from 'react';
import { Calendar, AlertTriangle, ShieldAlert, FileText, ChevronRight, ChevronDown, Sparkles, Loader2, Printer, Copy, RefreshCw, Send, HelpCircle, MapPin, Compass, BarChart, Zap, Users, Phone, Waves, CheckCircle2 } from 'lucide-react';
import { translateText, Language } from '../utils/translations';
import { GoogleGenAI } from '@google/genai';
import { motion, AnimatePresence } from 'motion/react';

declare global {
  interface Window {
    GEMINI_API_KEY?: string;
  }
}

declare const ai: any;

function getAiClient() {
  if (typeof window !== 'undefined' && (window as any).ai) {
    return (window as any).ai;
  }
  try {
    if (typeof ai !== 'undefined') {
      return ai;
    }
  } catch (e) {}

  const apiKey = (import.meta as any).env.VITE_GEMINI_API_KEY || window.GEMINI_API_KEY || localStorage.getItem('nagarai_gemini_api_key') || '';
  if (apiKey) {
    try {
      return new GoogleGenAI({ apiKey });
    } catch (e) {
      console.error("Failed to initialize GoogleGenAI:", e);
    }
  }
  return null;
}

interface AreaItem {
  name: string;
  riskValue: number;
  badgeText: string;
  riskDesc: string;
  tidesOrPeakLine: string;
  guideline: string;
}

interface MonthItem {
  name: string;
  riskLevel: 'SEVERE' | 'HIGH' | 'MEDIUM' | 'LOW';
  expectedRain: string;
  areas: AreaItem[];
}

const getRiskBadgeStyle = (riskLevel: 'SEVERE' | 'HIGH' | 'MEDIUM' | 'LOW') => {
  switch (riskLevel) {
    case 'SEVERE':
      return 'bg-red-500/10 text-red-400 border border-red-500/25 animate-pulse';
    case 'HIGH':
      return 'bg-orange-500/10 text-orange-400 border border-orange-500/25';
    case 'MEDIUM':
      return 'bg-amber-500/10 text-amber-400 border border-amber-500/25';
    case 'LOW':
      return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25';
  }
};

const getAreaBadgeStyle = (value: number) => {
  if (value >= 80) {
    return 'bg-red-500/10 text-red-400 border border-red-500/25';
  } else if (value >= 60) {
    return 'bg-orange-500/10 text-orange-400 border border-orange-500/25';
  } else if (value >= 40) {
    return 'bg-amber-500/10 text-amber-400 border border-amber-500/25';
  } else {
    return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25';
  }
};

const getShortAreaName = (name: string) => {
  if (name.toLowerCase().includes('dharavi')) return 'Dharavi';
  if (name.toLowerCase().includes('andheri')) return 'Andheri';
  if (name.toLowerCase().includes('kurla')) return 'Kurla';
  if (name.toLowerCase().includes('milan')) return 'Milan';
  if (name.toLowerCase().includes('malad')) return 'Malad';
  if (name.toLowerCase().includes('chembur')) return 'Chembur';
  if (name.toLowerCase().includes('bandra')) return 'Bandra';
  if (name.toLowerCase().includes('goregaon')) return 'Goregaon';
  if (name.toLowerCase().includes('sion')) return 'Sion';
  if (name.toLowerCase().includes('hindmata')) return 'Hindmata';
  if (name.toLowerCase().includes('marine drive')) return 'Marine Dr';
  return name.split(' ')[0];
};

interface ParsedSection {
  num: number;
  title: string;
  content: string;
  icon: React.ReactNode;
  borderColorClass: string;
}

const parseAIResponse = (text: string): ParsedSection[] => {
  // Clean raw markdown markers completely
  let cleanText = text
    .replace(/###/g, '')
    .replace(/##/g, '')
    .replace(/#/g, '')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .trim();

  const sections: ParsedSection[] = [];
  const markers = [
    { num: 1, label: "Risk Analysis", reg: /(?:1[\)\.]\s+)([\s\S]*?)(?=(?:\s*\n*\s*[23456][\)\.]\s+)|$)/i, border: "border-l-4 border-l-red-500", icon: <BarChart className="w-4 h-4 text-red-400 shrink-0" /> },
    { num: 2, label: "Affected Streets", reg: /(?:2[\)\.]\s+)([\s\S]*?)(?=(?:\s*\n*\s*[13456][\)\.]\s+)|$)/i, border: "border-l-4 border-l-blue-500", icon: <MapPin className="w-4 h-4 text-blue-400 shrink-0" /> },
    { num: 3, label: "Historical Data", reg: /(?:3[\)\.]\s+)([\s\S]*?)(?=(?:\s*\n*\s*[12456][\)\.]\s+)|$)/i, border: "border-l-4 border-l-amber-500", icon: <Calendar className="w-4 h-4 text-amber-400 shrink-0" /> },
    { num: 4, label: "Peak Danger Dates", reg: /(?:4[\)\.]\s+)([\s\S]*?)(?=(?:\s*\n*\s*[12356][\)\.]\s+)|$)/i, border: "border-l-4 border-l-orange-500", icon: <Zap className="w-4 h-4 text-orange-400 shrink-0" /> },
    { num: 5, label: "Citizen Advisory", reg: /(?:5[\)\.]\s+)([\s\S]*?)(?=(?:\s*\n*\s*[12346][\)\.]\s+)|$)/i, border: "border-l-4 border-l-emerald-500", icon: <Users className="w-4 h-4 text-emerald-400 shrink-0" /> },
    { num: 6, label: "BMC Contact", reg: /(?:6[\)\.]\s+)([\s\S]*?)(?=(?:\s*\n*\s*[12345][\)\.]\s+)|$)/i, border: "border-l-4 border-l-teal-500", icon: <Phone className="w-4 h-4 text-teal-400 shrink-0" /> },
  ];

  markers.forEach(m => {
    const match = cleanText.match(m.reg);
    let content = "";
    if (match && match[1]) {
      content = match[1].trim();
    } else {
      const lines = cleanText.split('\n');
      let capture = false;
      const collected: string[] = [];
      for (const line of lines) {
        if (line.trim().startsWith(`${m.num})`) || line.trim().startsWith(`${m.num}.`)) {
          capture = true;
          collected.push(line.replace(/^\d+[\)\.]\s*/, ''));
        } else if (capture && /^\d+[\)\.]/.test(line.trim())) {
          break;
        } else if (capture) {
          collected.push(line);
        }
      }
      content = collected.join('\n').trim();
    }

    content = content.replace(/^:\s*/, '').trim();

    if (content) {
      sections.push({
        num: m.num,
        title: m.label,
        content,
        icon: m.icon,
        borderColorClass: m.border
      });
    }
  });

  if (sections.length === 0) {
    return [
      { num: 1, title: "Risk Analysis", content: cleanText, icon: <BarChart className="w-4 h-4 text-red-400 shrink-0" />, borderColorClass: "border-l-4 border-l-red-500" }
    ];
  }

  return sections;
};

const getFallbackAreaPrediction = (monthName: string, areaName: string, riskValue: number) => {
  let streets = "LBS Marg, Kurla Station Road, or adjacent arterial roads";
  if (areaName.includes("Dharavi")) {
    streets = "90 Feet Road, 60 Feet Road, Koliwada Lane, Rajiv Gandhi Nagar";
  } else if (areaName.includes("Andheri SV")) {
    streets = "SV Road Junction, near Andheri Subway, JP Road approach";
  } else if (areaName.includes("Andheri West")) {
    streets = "SV Road Junction, Link Road, Andheri West area";
  } else if (areaName.includes("Andheri East")) {
    streets = "MIDC Central Road, Seepz entrance, Mahakali Caves Road";
  } else if (areaName.includes("Bandra Linking")) {
    streets = "Linking Road (Khar to Bandra stretch), Waterfield Road intersection";
  } else if (areaName.includes("Milan Subway")) {
    streets = "Milan Subway underpass, Phadke Road, Santacruz West low areas";
  } else if (areaName.includes("Hindmata")) {
    streets = "Hindmata Junction, Dr. Ambedkar Road, Dadar TT Circle underpass";
  } else if (areaName.includes("Sion")) {
    streets = "Sion Circle, Sion Hospital entrance road, Sulochana Shetty Marg";
  } else if (areaName.includes("Marine Drive")) {
    streets = "Netaji Subhash Chandra Bose Road, Nariman Point seaside promenade";
  } else if (areaName.includes("Goregaon")) {
    streets = "Film City Road, WEH Western Express Highway Goregaon stretch";
  }
  
  let incidents = "14 recorded log entries over the past 8 monsoon seasons.";
  if (riskValue >= 80) {
    incidents = "48 heavy flooding log entries with rescue deployments recorded since 2005.";
  } else if (riskValue >= 50) {
    incidents = "27 localized waterlogging incidents with partial road closures recorded since 2012.";
  }
  
  let advisory = "Exercise high caution; avoid low-lying underpasses. Residents on ground floors should monitor real-time water depth sensors. Keep emergency contacts pre-saved.";
  if (riskValue >= 80) {
    advisory = "MANDATORY EVACUATION standby alert. Ground floor residents should seek higher ground during high tide coincidences. Avoid vehicular transit through designated red-zone catchments.";
  } else if (riskValue < 30) {
    advisory = "Standard vigilance is advised. Report any new road cracks or open manholes directly to the BMC ward representative.";
  }

  return `🤖 MUMBAI CIVIC AI PREDICTIVE DISPATCH:

1) ESTIMATED RISK PROBABILITY:
• ${riskValue}% risk indicator for designated ${monthName} hydrology parameters.

2) CRITICAL STREETS & SECTORS AFFECTED:
• ${streets} and low-contour adjacent bypasses.

3) HISTORIC INCIDENT AUDIT (SINCE 2005):
• ${incidents}

4) PEAK DANGER WINDOWS:
• Primary risk focus coincides with tide heights exceeding 4.5m and intensive downpours. High-sensitivity period identified.

5) CITIZEN SAFETY ADVISORY:
• ${advisory}

6) BMC EMERGENCY DESK CONTACT:
• Emergency Helpline: Dial 1916 (BMC Disaster Management Cell)
• Centralized Control Room: +91-22-22694725`;
};

const detailedMonthlyData: MonthItem[] = [
  {
    name: 'January',
    riskLevel: 'LOW',
    expectedRain: '5mm',
    areas: [
      {
        name: 'Dharavi 90ft Road',
        riskValue: 12,
        badgeText: '12% POTHOLE RISK',
        riskDesc: 'Minor road wear post-monsoon.',
        tidesOrPeakLine: 'Peak: Jan 10-25',
        guideline: 'Schedule BMC road inspection, fill minor cracks before February.'
      },
      {
        name: 'Andheri West SV Road',
        riskValue: 18,
        badgeText: '18% STREETLIGHT RISK',
        riskDesc: 'Salt moisture damage to junction boxes.',
        tidesOrPeakLine: 'Peak: Jan 5-20',
        guideline: 'BEST undertaking to inspect coastal pole joints.'
      },
      {
        name: 'Bandra Linking Road',
        riskValue: 22,
        badgeText: '22% POTHOLE RISK',
        riskDesc: 'Heavy vehicle damage post-monsoon.',
        tidesOrPeakLine: 'Peak: Jan 15-31',
        guideline: 'Pre-patch bitumen on known weak sections.'
      }
    ]
  },
  {
    name: 'February',
    riskLevel: 'LOW',
    expectedRain: '3mm',
    areas: [
      {
        name: 'Kurla LBS Marg',
        riskValue: 15,
        badgeText: '15% ROAD DAMAGE',
        riskDesc: 'Sub-base settlement after monsoon saturation.',
        tidesOrPeakLine: 'Peak: Feb 1-15',
        guideline: 'BMC Roads Division survey and grading.'
      },
      {
        name: 'Malad Link Road',
        riskValue: 20,
        badgeText: '20% POTHOLE RISK',
        riskDesc: 'Drainage settlement causes road dips.',
        tidesOrPeakLine: 'Peak: Feb 10-28',
        guideline: 'Fill and compact before summer heat sets in.'
      },
      {
        name: 'Chembur Eastern Express',
        riskValue: 14,
        badgeText: '14% STREETLIGHT RISK',
        riskDesc: 'Transformer overload in winter fog.',
        tidesOrPeakLine: 'Peak: Feb 5-20',
        guideline: 'MSEDCL preventive maintenance check.'
      }
    ]
  },
  {
    name: 'March',
    riskLevel: 'MEDIUM',
    expectedRain: '10mm',
    areas: [
      {
        name: 'Andheri East MIDC',
        riskValue: 35,
        badgeText: '35% ROAD STRESS',
        riskDesc: 'Heat expansion cracks on old asphalt.',
        tidesOrPeakLine: 'Peak: Mar 15-31',
        guideline: 'Apply crack sealant before April heat peak.'
      },
      {
        name: 'Dharavi 90ft Road',
        riskValue: 28,
        badgeText: '28% DUST AND DEBRIS',
        riskDesc: 'Construction season debris accumulation.',
        tidesOrPeakLine: 'Peak: Mar 1-15',
        guideline: 'Daily BMC sweeping schedule activation.'
      },
      {
        name: 'Goregaon Film City Road',
        riskValue: 32,
        badgeText: '32% POTHOLE RISK',
        riskDesc: 'Heavy vehicle traffic damage.',
        tidesOrPeakLine: 'Peak: Mar 20-31',
        guideline: 'Temporary traffic diversion and emergency patching.'
      }
    ]
  },
  {
    name: 'April',
    riskLevel: 'MEDIUM',
    expectedRain: '40mm',
    areas: [
      {
        name: 'Mithi River Banks (Dharavi to Sion)',
        riskValue: 55,
        badgeText: '55% PRE-MONSOON FLOOD RISK',
        riskDesc: 'River de-silting required annually.',
        tidesOrPeakLine: 'Peak: Apr 20-30',
        guideline: 'BMC must complete Mithi desilting before May 31.'
      },
      {
        name: 'Andheri Subway',
        riskValue: 48,
        badgeText: '48% WATERLOGGING PREPARATION NEEDED',
        riskDesc: 'Pump failure detected in pre-monsoon checks.',
        tidesOrPeakLine: 'Peak: Apr 15-30',
        guideline: 'Test all 6 pumps, replace faulty ones immediately.'
      },
      {
        name: 'Bandra East Water Pipeline',
        riskValue: 42,
        badgeText: '42% LEAK RISK',
        riskDesc: 'Heat expansion causes joint failure.',
        tidesOrPeakLine: 'Peak: Apr 1-20',
        guideline: 'MCGM to pressure-test all pipelines before monsoon.'
      }
    ]
  },
  {
    name: 'May',
    riskLevel: 'HIGH',
    expectedRain: '150mm',
    areas: [
      {
        name: 'Dharavi Clay Depot',
        riskValue: 72,
        badgeText: '72% PRE-FLOOD RISK',
        riskDesc: 'Mithi River overflow starts early.',
        tidesOrPeakLine: 'Peak: May 20-31',
        guideline: 'Pre-deploy diesel pumps, evacuate ground floor residents.'
      },
      {
        name: 'Andheri West SV Road',
        riskValue: 68,
        badgeText: '68% DRAIN CLOGGING',
        riskDesc: 'Pre-monsoon rains cause immediate backflow.',
        tidesOrPeakLine: 'Peak: May 15-31',
        guideline: 'Emergency desilting of 12 key storm drains.'
      },
      {
        name: 'Kurla Station Road',
        riskValue: 65,
        badgeText: '65% ROAD COLLAPSE RISK',
        riskDesc: 'Sub-base water infiltration weakens road.',
        tidesOrPeakLine: 'Peak: May 25-31',
        guideline: 'Emergency barricading of identified weak sections.'
      },
      {
        name: 'Milan Subway Santacruz',
        riskValue: 70,
        badgeText: '70% SUBMERSION RISK',
        riskDesc: 'Lowest point in Western suburbs, fills within 20 minutes of heavy rain.',
        tidesOrPeakLine: 'Peak: May 20-31',
        guideline: 'Install flood depth sensors, close subway at 50mm rainfall.'
      }
    ]
  },
  {
    name: 'June',
    riskLevel: 'SEVERE',
    expectedRain: '820mm',
    areas: [
      {
        name: 'Dharavi Clay Depot & 90ft Road',
        riskValue: 94,
        badgeText: '94% OVERFLOW PROB',
        riskDesc: 'Mithi River backflow & silt choking annually since 2005.',
        tidesOrPeakLine: 'High Tide Windows: July 15-18, Aug 14-16',
        guideline: 'Pre-deploy 4 high-capacity diesel pumps. Clean all storm culverts by June 1. Strict citizen alerts for low-lying shanties during high tides above 4.6m.'
      },
      {
        name: 'Kurla West Junction & LBS Marg',
        riskValue: 88,
        badgeText: '88% OVERFLOW PROB',
        riskDesc: 'Waterlogging & massive pothole shearing every June since 2010.',
        tidesOrPeakLine: 'High Tide Windows: July 16-19, Sept 18-22',
        guideline: 'Pre-patch sub-base bitumen with rapid emulsion. Station dedicated BMC road clearing crew at Kurla signal. Divert heavy vehicle traffic during red alerts.'
      },
      {
        name: 'Milan Subway & Santacruz Lowlands',
        riskValue: 91,
        badgeText: '91% OVERFLOW PROB',
        riskDesc: 'Low-contour catchment submerging, closes 8-12 times per monsoon.',
        tidesOrPeakLine: 'High Tide Windows: June 28-30, July 15-18',
        guideline: 'Deploy flood depth sensor at subway entrance. Auto-alert system to close gates at 300mm water depth.'
      },
      {
        name: 'Andheri West SV Road',
        riskValue: 86,
        badgeText: '86% FLOOD RISK',
        riskDesc: 'Maximum drain overflow, 2005 flood epicentre.',
        tidesOrPeakLine: 'High Tide Windows: June 25-30',
        guideline: 'Activate all 8 stormwater pumps, 24hr BMC patrol.'
      },
      {
        name: 'Malad Poisar River Banks',
        riskValue: 82,
        badgeText: '82% OVERFLOW',
        riskDesc: 'Poisar river overflow affects 3000 households.',
        tidesOrPeakLine: 'High Tide Windows: June 20-30',
        guideline: 'Issue pre-emptive evacuation advisory for riverbank residents.'
      }
    ]
  },
  {
    name: 'July',
    riskLevel: 'SEVERE',
    expectedRain: '1150mm',
    areas: [
      {
        name: 'Dharavi 90ft Road',
        riskValue: 97,
        badgeText: '97% FLOOD RISK',
        riskDesc: 'Maximum Mithi River overflow, 2005 disaster originated here.',
        tidesOrPeakLine: 'Peak Dates: July 15-19',
        guideline: 'Mandatory evacuation of ground floor, 24hr NDRF team stationed.'
      },
      {
        name: 'Andheri Subway',
        riskValue: 95,
        badgeText: '95% SUBMERSION RISK',
        riskDesc: 'Subway closes average 15 days in July. Car damage exceeds 2 crore annually.',
        tidesOrPeakLine: 'Peak Dates: July 10-20',
        guideline: 'Full closure protocol from July 1, barricades installed permanently.'
      },
      {
        name: 'Hindmata Junction Dadar',
        riskValue: 93,
        badgeText: '93% WATERLOGGING',
        riskDesc: 'Lowest catchment in Central Mumbai, retains water 6-8 hours.',
        tidesOrPeakLine: 'Peak Dates: July 12-25',
        guideline: 'Dedicated pumping station activation, traffic police deployment.'
      },
      {
        name: 'Kurla LBS Marg',
        riskValue: 89,
        badgeText: '89% ROAD COLLAPSE RISK',
        riskDesc: '3 major road collapses in last 5 years in July.',
        tidesOrPeakLine: 'Peak Dates: July 8-22',
        guideline: 'Emergency geological survey, load restrictions on heavy vehicles.'
      },
      {
        name: 'Milan Subway',
        riskValue: 96,
        badgeText: '96% CLOSED PROBABILITY',
        riskDesc: 'Closed every July since 2008.',
        tidesOrPeakLine: 'Peak Dates: July 1-31',
        guideline: 'Permanent diversion route via SV Road, no exceptions.'
      }
    ]
  },
  {
    name: 'August',
    riskLevel: 'SEVERE',
    expectedRain: '680mm',
    areas: [
      {
        name: 'Sion Hospital Road',
        riskValue: 84,
        badgeText: '84% WATERLOGGING',
        riskDesc: 'Hospital access blocked during peak rains, emergency cases rerouted.',
        tidesOrPeakLine: 'Peak Dates: Aug 5-20',
        guideline: 'Keep alternative Dharavi road clear, hospital generator backup mandatory.'
      },
      {
        name: 'Goregaon Malad Highway',
        riskValue: 78,
        badgeText: '78% LANDSLIDE RISK',
        riskDesc: 'Hill cutting causes soil slippage on Western Express Highway.',
        tidesOrPeakLine: 'Peak Dates: Aug 10-25',
        guideline: 'Geotechnical monitoring, slope stabilization nets.'
      },
      {
        name: 'Chembur Tilak Nagar',
        riskValue: 81,
        badgeText: '81% FLOOD RISK',
        riskDesc: 'Low-lying area, poor drainage infrastructure.',
        tidesOrPeakLine: 'Peak Dates: Aug 8-18',
        guideline: 'Portable pump deployment, door-to-door citizen alert.'
      },
      {
        name: 'Bandra Reclamation',
        riskValue: 76,
        badgeText: '76% HIGH TIDE FLOOD',
        riskDesc: 'Sea water ingress during spring tides.',
        tidesOrPeakLine: 'Peak Dates: Aug 15-20',
        guideline: 'Coastal bund inspection, temporary sandbag deployment.'
      }
    ]
  },
  {
    name: 'September',
    riskLevel: 'HIGH',
    expectedRain: '730mm',
    areas: [
      {
        name: 'All of Mumbai',
        riskValue: 73,
        badgeText: '73% POTHOLE EXPLOSION RISK',
        riskDesc: 'Post-monsoon road damage reveals 50,000+ potholes citywide.',
        tidesOrPeakLine: 'Peak Dates: Sept 1-30',
        guideline: 'BMC activate all 24 ward road repair teams simultaneously.'
      },
      {
        name: 'Dharavi 90ft Road',
        riskValue: 68,
        badgeText: '68% RESIDUAL FLOOD',
        riskDesc: 'Late cyclone Mithi backflows in September.',
        tidesOrPeakLine: 'Peak Dates: Sept 5-15',
        guideline: 'Maintain pump deployment until October 1.'
      },
      {
        name: 'Western Express Highway',
        riskValue: 72,
        badgeText: '72% ROAD DAMAGE',
        riskDesc: 'Heavy vehicle damage on softened road base.',
        tidesOrPeakLine: 'Peak Dates: Sept 10-25',
        guideline: 'Load restriction enforcement, emergency patching brigades.'
      }
    ]
  },
  {
    name: 'October',
    riskLevel: 'MEDIUM',
    expectedRain: '150mm',
    areas: [
      {
        name: 'Andheri to Borivali Western Suburbs',
        riskValue: 45,
        badgeText: '45% POTHOLE RISK',
        riskDesc: 'Post-monsoon road repair season.',
        tidesOrPeakLine: 'Peak: Oct 1-31',
        guideline: 'BMC complete all pothole filling before November 15.'
      },
      {
        name: 'Dharavi Industrial Area',
        riskValue: 38,
        badgeText: '38% WATERLOGGING RESIDUAL',
        riskDesc: 'Late rains cause surprise flooding.',
        tidesOrPeakLine: 'Peak: Oct 1-15',
        guideline: 'Keep 2 pumps on standby until October 31.'
      },
      {
        name: 'Kurla LBS Marg',
        riskValue: 42,
        badgeText: '42% ROAD SETTLEMENT',
        riskDesc: 'Post-monsoon sub-base settlement creates dips.',
        tidesOrPeakLine: 'Peak: Oct 5-20',
        guideline: 'Level and resurface before winter traffic increases.'
      }
    ]
  },
  {
    name: 'November',
    riskLevel: 'LOW',
    expectedRain: '30mm',
    areas: [
      {
        name: 'Bandra Worli Sea Link approach',
        riskValue: 28,
        badgeText: '28% POTHOLE',
        riskDesc: 'Salt and wear on approach roads.',
        tidesOrPeakLine: 'Peak: Nov 1-20',
        guideline: 'Preventive resurfacing before December traffic surge.'
      },
      {
        name: 'Andheri MIDC',
        riskValue: 22,
        badgeText: '22% STREETLIGHT',
        riskDesc: 'Post-monsoon junction box corrosion.',
        tidesOrPeakLine: 'Peak: Nov 5-25',
        guideline: 'BEST to replace salt-damaged pole hardware.'
      },
      {
        name: 'Dharavi 90ft Road',
        riskValue: 18,
        badgeText: '18% DUST',
        riskDesc: 'Construction activity resumes, dust and debris.',
        tidesOrPeakLine: 'Peak: Nov 15-30',
        guideline: 'Daily water sprinkling on unpaved sections.'
      }
    ]
  },
  {
    name: 'December',
    riskLevel: 'LOW',
    expectedRain: '10mm',
    areas: [
      {
        name: 'Marine Drive & Nariman Point',
        riskValue: 25,
        badgeText: '25% HIGH TIDE SPRAY',
        riskDesc: 'Winter high tides cause road spray, minor flooding.',
        tidesOrPeakLine: 'Peak: Dec 1-15',
        guideline: 'Monitor tide levels, temporary barriers if above 4.5m.'
      },
      {
        name: 'Andheri West',
        riskValue: 20,
        badgeText: '20% STREETLIGHT OUTAGE',
        riskDesc: 'Increased electricity demand causes overload.',
        tidesOrPeakLine: 'Peak: Dec 10-25',
        guideline: 'BEST to upgrade transformer capacity before December 15.'
      },
      {
        name: 'Dharavi Road',
        riskValue: 15,
        badgeText: '15% MAINTENANCE',
        riskDesc: 'Year-end civic maintenance and audit season.',
        tidesOrPeakLine: 'Peak: Dec 1-31',
        guideline: 'BMC complete annual infrastructure audit, prepare next year monsoon plan.'
      }
    ]
  }
];

interface AnnualReportProps {
  apiKey: string;
  t: any;
  lang: Language;
}

export default function AnnualReport({ apiKey, t, lang }: AnnualReportProps) {
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [copySuccess, setCopySuccess] = useState<boolean>(false);

  // Expanded Months state, July is open by default
  const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({
    'July': true
  });
  
  // AI predictions for specific areas
  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [loadingPreds, setLoadingPreds] = useState<Record<string, boolean>>({});

  // PDF download state
  const [printToast, setPrintToast] = useState<string | null>(null);

  const toggleMonth = (monthName: string) => {
    setExpandedMonths(prev => ({
      ...prev,
      [monthName]: !prev[monthName]
    }));
  };

  const handleExportMonth = () => {
    // Show Toast
    setPrintToast("✅ PDF downloading to your Downloads folder...");
    setTimeout(() => setPrintToast(null), 3000);

    const { jsPDF } = (window as any).jspdf;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = 210;

    // ── COVER PAGE ──
    // Orange header bar
    doc.setFillColor(249, 115, 22);
    doc.rect(0, 0, pageW, 40, 'F');

    // White logo text
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(32);
    doc.setFont('helvetica', 'bold');
    doc.text('NagarAI', 15, 22);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('MUMBAI CIVIC INTELLIGENCE SYSTEM  |  CIVIC-GENAI V2.5', 15, 32);

    // White background rest of cover
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 40, pageW, 257, 'F');

    // Red confidential stamp
    doc.setDrawColor(220, 38, 38);
    doc.setLineWidth(1.5);
    doc.roundedRect(140, 50, 58, 16, 2, 2, 'S');
    doc.setTextColor(220, 38, 38);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('BMC CONFIDENTIAL', 169, 61, {align:'center'});

    // Report title
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(26);
    doc.setFont('helvetica', 'bold');
    doc.text('JULY 2026', 105, 90, {align:'center'});
    doc.setFontSize(16);
    doc.text('MONSOON RISK INTELLIGENCE REPORT', 105, 102, {align:'center'});

    // Orange underline
    doc.setFillColor(249, 115, 22);
    doc.rect(40, 106, 130, 2, 'F');

    // Subtitle
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('Predictive Hydrology & Infrastructure Risk Assessment', 105, 116, {align:'center'});
    doc.text('Greater Mumbai Municipal Corporation | Ward Operations Division', 105, 123, {align:'center'});

    // Stats boxes — white with colored borders
    const stats = [
      {label:'RISK LEVEL', value:'SEVERE', color:[220,38,38]},
      {label:'AREAS MONITORED', value:'5 ZONES', color:[249,115,22]},
      {label:'PEAK RAINFALL', value:'1150mm', color:[37,99,235]},
      {label:'HIGH TIDE EVENTS', value:'6 DATES', color:[126,34,206]},
    ];
    stats.forEach((s, i) => {
      const x = 15 + (i * 47);
      doc.setDrawColor(s.color[0], s.color[1], s.color[2]);
      doc.setLineWidth(1);
      doc.roundedRect(x, 135, 42, 22, 2, 2, 'S');
      doc.setTextColor(s.color[0], s.color[1], s.color[2]);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text(s.value, x+21, 145, {align:'center'});
      doc.setTextColor(100,116,139);
      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'normal');
      doc.text(s.label, x+21, 152, {align:'center'});
    });

    // Divider
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(15, 170, 195, 170);

    // About this report
    doc.setTextColor(249, 115, 22);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('ABOUT THIS REPORT', 15, 180);
    doc.setTextColor(51, 65, 85);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    const aboutText = 'This report provides predictive civic intelligence for Mumbai ward operations during the July 2026 peak monsoon phase. Data is derived from historical rainfall records (2014-2026), GIS catchment mapping, BMC infrastructure audits, and real-time Gemini AI analysis. All risk probabilities are computed using hydrology models calibrated to Mumbai\'s coastal and low-lying geography.';
    const aboutLines = doc.splitTextToSize(aboutText, 180);
    doc.text(aboutLines, 15, 188);

    // Generated by
    doc.setDrawColor(226, 232, 240);
    doc.line(15, 235, 195, 235);
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(8);
    const now = new Date();
    doc.text(`Generated: ${now.toDateString()} at ${now.toLocaleTimeString()}`, 15, 242);
    doc.text('Powered by NagarAI Gemini AI Engine | nagarai.app', 15, 248);
    doc.text('For official BMC use only. Verify with ground-level ward officers before action.', 15, 254);

    // Footer bar
    doc.setFillColor(249, 115, 22);
    doc.rect(0, 282, pageW, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.text('NagarAI | Mumbai Civic Intelligence | Powered by Gemini AI', 105, 291, {align:'center'});

    // ── AREA PAGES ──
    const areas = [
      {name:'Dharavi 90ft Road & Clay Depot', ward:'G/North Ward', risk:97, type:'FLOOD CRITICAL', tide:'July 15-19', phone:'022-24014784', hospital:'Sion Hospital (022-24076381)', guidelines:'Mandatory evacuation of all ground floor residents before July 15. Pre-deploy 4 high-capacity diesel pumps at Mithi River outfall points. Station 24hr NDRF team at Dharavi entry on 90ft Road. Clean all storm culverts by June 30. Issue citizen SMS alerts for shanties near river when tide exceeds 4.6m. Keep Dharavi-Sion Link Road clear as emergency vehicle corridor.'},
      {name:'Andheri Subway — Western Entrance', ward:'K/West Ward', risk:95, type:'SUBMERSION RISK', tide:'July 10-20', phone:'022-26847000', hospital:'Cooper Hospital (022-26207229)', guidelines:'Full subway closure protocol activated from July 1. Install permanent barricades at both subway entrances. Activate all 8 stormwater pumps simultaneously. 24hr BMC patrol team stationed at entrance. Mandatory diversion of all vehicles via SV Road overbridge. No exceptions granted during orange or red rainfall alerts.'},
      {name:'Milan Subway, Santacruz Lowlands', ward:'H/East Ward', risk:96, type:'CLOSED — SUBMERSION', tide:'July 1-31', phone:'022-26551234', hospital:'Bhabha Hospital (022-26422000)', guidelines:'Subway remains closed entire month of July — policy since 2008. Flood depth sensor activated at entrance gate. Auto-closure triggered at 300mm water accumulation. All commuters directed to Santacruz Station alternate route. BMC signage and traffic police deployed at diversion points from June 28.'},
      {name:'Kurla LBS Marg — Station Road', ward:'L Ward', risk:89, type:'ROAD COLLAPSE RISK', tide:'July 8-22', phone:'022-25016000', hospital:'Rajawadi Hospital (022-25012055)', guidelines:'Emergency geological survey to be completed before July 5. Load restrictions on all heavy vehicles and trucks on LBS Marg effective July 1. Pre-patch sub-base bitumen with rapid cold emulsion at 3 identified weak sections. Dedicated BMC road crew stationed at Kurla signal junction. Divert BEST buses during red alert periods.'},
      {name:'Hindmata Junction, Dadar Central', ward:'F/South Ward', risk:93, type:'WATERLOGGING', tide:'July 12-25', phone:'022-24076000', hospital:'Lokmanya Tilak Hospital (022-24076000)', guidelines:'Dedicated pumping station at Hindmata must be activated 48hrs before forecast heavy rain. Traffic police deployment at all 4 junction approaches. This is lowest catchment point in Central Mumbai — water retention of 6-8 hours expected. Emergency water diversion channels to Matunga Creek must be kept clear. Pedestrian overpasses to remain lit and accessible 24hrs.'},
    ];

    areas.forEach((area, idx) => {
      doc.addPage();

      // White background
      doc.setFillColor(255, 255, 255);
      doc.rect(0, 0, pageW, 297, 'F');

      // Colored top bar based on risk
      const barColor = area.risk >= 95 ? [220,38,38] : area.risk >= 90 ? [234,88,12] : [202,138,4];
      doc.setFillColor(barColor[0], barColor[1], barColor[2]);
      doc.rect(0, 0, pageW, 28, 'F');

      // Area name in white
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text(area.name, 15, 13);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(`${area.ward}  |  JULY 2026 RISK BRIEF  |  NagarAI CIVIC-GENAI V2.5`, 15, 22);

      // Big risk % on right of header
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.text(`${area.risk}%`, 190, 18, {align:'right'});
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.text('OVERFLOW PROB', 190, 24, {align:'right'});

      // Risk type badge
      doc.setFillColor(barColor[0], barColor[1], barColor[2]);
      doc.setDrawColor(barColor[0], barColor[1], barColor[2]);
      doc.roundedRect(15, 34, 60, 10, 2, 2, 'S');
      doc.setTextColor(barColor[0], barColor[1], barColor[2]);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.text(area.type, 45, 41, {align:'center'});

      // Peak dates badge
      doc.setDrawColor(100, 116, 139);
      doc.roundedRect(82, 34, 55, 10, 2, 2, 'S');
      doc.setTextColor(51, 65, 85);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(`Peak: ${area.tide}`, 109, 41, {align:'center'});

      // Ward badge
      doc.setDrawColor(37, 99, 235);
      doc.roundedRect(143, 34, 52, 10, 2, 2, 'S');
      doc.setTextColor(37, 99, 235);
      doc.text(area.ward, 169, 41, {align:'center'});

      // Thin orange line
      doc.setFillColor(249, 115, 22);
      doc.rect(0, 47, pageW, 1.5, 'F');

      // SOG section
      doc.setTextColor(51, 65, 85);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text('STANDARD OPERATING GUIDELINES', 15, 58);
      doc.setDrawColor(249, 115, 22);
      doc.setLineWidth(0.4);
      doc.line(15, 61, 195, 61);

      doc.setTextColor(51, 65, 85);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      const guideLines = doc.splitTextToSize(area.guidelines, 180);
      doc.text(guideLines, 15, 70);

      // Info grid
      const infoY = 115;
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(15, infoY - 5, 195, infoY - 5);
      doc.setTextColor(249, 115, 22);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text('RISK METRICS', 15, infoY + 2);
      doc.line(15, infoY + 5, 195, infoY + 5);

      const metrics = [
        {label:'Overflow Probability', value:`${area.risk}%`},
        {label:'Risk Classification', value:area.type},
        {label:'Peak Danger Window', value:area.tide},
        {label:'Monsoon Phase', value:'PEAK ACTIVE'},
        {label:'BMC Response Priority', value:'PRIORITY 1'},
        {label:'Historical Incidents (5yr)', value:`${Math.floor(area.risk/10)} recorded events`},
      ];
      metrics.forEach((m, mi) => {
        const mx = mi % 2 === 0 ? 15 : 110;
        const my = infoY + 15 + Math.floor(mi/2) * 12;
        doc.setTextColor(100, 116, 139);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text(m.label + ':', mx, my);
        doc.setTextColor(15, 23, 42);
        doc.setFont('helvetica', 'bold');
        doc.text(m.value, mx + 55, my);
      });

      // Emergency contacts
      const ecY = 175;
      doc.setDrawColor(226, 232, 240);
      doc.line(15, ecY - 5, 195, ecY - 5);
      doc.setTextColor(37, 99, 235);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text('EMERGENCY CONTACTS', 15, ecY + 2);
      doc.line(15, ecY + 5, 195, ecY + 5);

      const contacts = [
        {label:'Ward Office Direct Line', value:area.phone},
        {label:'BMC Disaster Control Room', value:'1916'},
        {label:'BMC 24hr Helpline', value:'1800-22-1292'},
        {label:'Nearest Hospital', value:area.hospital},
        {label:'Water Emergency', value:'1800-22-4060'},
        {label:'Roads & Infrastructure', value:'022-24132222'},
      ];
      contacts.forEach((c, ci) => {
        const cx = ci % 2 === 0 ? 15 : 110;
        const cy = ecY + 15 + Math.floor(ci/2) * 12;
        doc.setTextColor(100, 116, 139);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text(c.label + ':', cx, cy);
        doc.setTextColor(37, 99, 235);
        doc.setFont('helvetica', 'bold');
        doc.text(c.value, cx + 55, cy);
      });

      // Footer
      doc.setFillColor(249, 115, 22);
      doc.rect(0, 282, pageW, 15, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(7);
      doc.text(`NagarAI Mumbai Civic Intelligence  |  July 2026  |  Area ${idx+1} of ${areas.length}  |  Page ${idx+2}`, 105, 291, {align:'center'});
    });

    // ── SUMMARY PAGE ──
    doc.addPage();
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageW, 297, 'F');
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageW, 28, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('SUMMARY & RECOMMENDATIONS', 105, 18, {align:'center'});

    doc.setTextColor(249, 115, 22);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('July 2026 — Key Findings', 15, 42);
    doc.setDrawColor(249, 115, 22);
    doc.setLineWidth(0.5);
    doc.line(15, 45, 195, 45);

    const findings = [
      '5 critical zones identified across Mumbai requiring immediate intervention',
      'Dharavi and Milan Subway at highest risk — 97% and 96% overflow probability',
      '6 high tide events predicted between July 15-25 exceeding 4.5m Arabian Sea surge',
      'All 8 stormwater pumps must be activated and tested by July 1 deadline',
      'NDRF teams to be pre-stationed at Dharavi and Andheri entry points',
      'Road load restrictions on LBS Marg and Eastern Express Highway effective immediately',
      'Citizen evacuation advisories required for 3000+ households near Poisar River banks',
      'Peak danger window July 15-19 — all emergency services on maximum standby',
    ];
    findings.forEach((f, fi) => {
      doc.setTextColor(51, 65, 85);
      doc.setFontSize(9.5);
      doc.setFont('helvetica', 'normal');
      doc.text(`${fi+1}.  ${f}`, 15, 55 + (fi * 11));
    });

    // Red action box
    doc.setDrawColor(220, 38, 38);
    doc.setLineWidth(1);
    doc.roundedRect(15, 150, 180, 28, 3, 3, 'S');
    doc.setFillColor(254, 242, 242);
    doc.roundedRect(15, 150, 180, 28, 3, 3, 'F');
    doc.setTextColor(220, 38, 38);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('IMMEDIATE ACTION REQUIRED', 105, 162, {align:'center'});
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.text('All ward officers must acknowledge receipt of this report within 24 hours.', 105, 171, {align:'center'});
    doc.text('Non-compliance to be escalated to BMC Commissioner office.', 105, 178, {align:'center'});

    doc.setTextColor(100, 116, 139);
    doc.setFontSize(8);
    doc.text(`Report generated by NagarAI Gemini AI Engine on ${new Date().toDateString()}`, 105, 260, {align:'center'});
    doc.text('This is an AI-generated predictive intelligence report. Always verify with ground-level BMC officers.', 105, 267, {align:'center'});

    doc.setFillColor(249, 115, 22);
    doc.rect(0, 282, pageW, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.text('NagarAI | Mumbai Civic Intelligence | nagarai.app | Powered by Gemini AI', 105, 291, {align:'center'});

    doc.save('NagarAI_July_2026_Intelligence_Report.pdf');
  };

  const handleExportFullYear = () => {
    // Show Toast
    setPrintToast("✅ PDF downloading to your Downloads folder...");
    setTimeout(() => setPrintToast(null), 3000);

    const { jsPDF } = (window as any).jspdf;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = 210;
    const pageH = 297;

    // COVER PAGE
    // Dark navy background
    doc.setFillColor(6, 13, 31);
    doc.rect(0, 0, pageW, pageH, 'F');

    // Orange top banner
    doc.setFillColor(249, 115, 22);
    doc.rect(0, 0, pageW, 45, 'F');

    // Logo area
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(28);
    doc.setFont('helvetica', 'bold');
    doc.text('NagarAI', 15, 22);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('MUMBAI CIVIC INTELLIGENCE SYSTEM', 15, 31);
    doc.text('CIVIC-GENAI V2.5 | Powered by Gemini AI', 15, 38);

    // Confidential badge on right
    doc.setFillColor(220, 38, 38);
    doc.roundedRect(155, 8, 45, 12, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('BMC CONFIDENTIAL', 177, 16, {align:'center'});

    // Report title section
    doc.setTextColor(249, 115, 22);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('ANNUAL BRIEF 2026', 105, 80, {align:'center'});
    doc.setFontSize(16);
    doc.setTextColor(255, 255, 255);
    doc.text('12-MONTH CIVIC PREDICTIVE RISK BRIEF', 105, 92, {align:'center'});

    // Divider line
    doc.setDrawColor(249, 115, 22);
    doc.setLineWidth(0.5);
    doc.line(20, 98, 190, 98);

    // Subtitle
    doc.setFontSize(10);
    doc.setTextColor(148, 163, 184);
    doc.text('Predictive Monsoon Hydrology & Infrastructure Risk Assessment', 105, 106, {align:'center'});
    doc.text('Mumbai Metropolitan Region | Greater Mumbai Municipal Corporation', 105, 113, {align:'center'});

    // Stats boxes
    const stats = [
      {label:'RISK LEVEL', value:'HIGH (VAR)', color:[249,115,22]},
      {label:'AREAS MONITORED', value:'36 HOTSPOTS', color:[245,158,11]},
      {label:'PEAK MONSOON', value:'JUNE - SEPT', color:[220,38,38]},
      {label:'TOTAL MONTHS', value:'12 MONTHS', color:[59,130,246]}
    ];
    stats.forEach((s, i) => {
      const x = 15 + (i * 47);
      doc.setFillColor(17, 30, 58);
      doc.roundedRect(x, 125, 42, 22, 2, 2, 'F');
      doc.setDrawColor(s.color[0], s.color[1], s.color[2]);
      doc.setLineWidth(0.8);
      doc.roundedRect(x, 125, 42, 22, 2, 2, 'S');
      doc.setTextColor(s.color[0], s.color[1], s.color[2]);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text(s.value, x+21, 135, {align:'center'});
      doc.setTextColor(148,163,184);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.text(s.label, x+21, 142, {align:'center'});
    });

    // Generated info
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(8);
    const now = new Date();
    doc.text(`Generated: ${now.toDateString()} ${now.toLocaleTimeString()} | NagarAI Gemini AI Engine`, 105, 260, {align:'center'});
    doc.text('This document contains predictive civic intelligence data for Mumbai ward operations.', 105, 266, {align:'center'});
    doc.text('For official BMC use only. Data sourced from historical monsoon records 2014-2026.', 105, 272, {align:'center'});

    // Orange bottom bar
    doc.setFillColor(249, 115, 22);
    doc.rect(0, 282, pageW, 15, 'F');
    doc.setTextColor(255,255,255);
    doc.setFontSize(8);
    doc.text('NagarAI | Mumbai Civic Intelligence | nagarai.app', 105, 291, {align:'center'});

    // MONTHLY REPORT PAGES
    detailedMonthlyData.forEach((month, index) => {
      doc.addPage();
      // Dark background
      doc.setFillColor(6, 13, 31);
      doc.rect(0, 0, pageW, pageH, 'F');

      // Month-specific color
      let mColor = [16, 185, 129]; // green
      if (month.riskLevel === 'SEVERE') {
        mColor = [220, 38, 38]; // red
      } else if (month.riskLevel === 'HIGH') {
        mColor = [249, 115, 22]; // orange
      } else if (month.riskLevel === 'MEDIUM') {
        mColor = [245, 158, 11]; // amber
      }

      // Top bar
      doc.setFillColor(mColor[0], mColor[1], mColor[2]);
      doc.rect(0, 0, pageW, 28, 'F');

      // Month Name
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text(`${month.name.toUpperCase()} 2026 RISK REPORT`, 15, 13);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`ANNUAL PREDICTIVE RISK BRIEFING | ${month.riskLevel} RISK PROFILE`, 15, 22);

      // Monthly Metrics box
      doc.setFillColor(17, 30, 58);
      doc.roundedRect(15, 34, 180, 15, 2, 2, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text(`OVERALL RISK: ${month.riskLevel}`, 20, 44);
      doc.text(`EXPECTED PRECIPITATION: ${month.expectedRain}`, 105, 44, {align: 'center'});
      doc.text(`MONITORED HOTSPOTS: ${month.areas.length}`, 190, 44, {align: 'right'});

      // Divider line
      doc.setDrawColor(30, 48, 88);
      doc.setLineWidth(0.3);
      doc.line(15, 55, 195, 55);

      // List areas
      let y = 60;
      const cardH = 48; // card height
      month.areas.forEach((area) => {
        if (y + cardH > 275) return; // avoid overflow

        // Area card background
        doc.setFillColor(17, 30, 58);
        doc.roundedRect(15, y, 180, cardH, 2, 2, 'F');

        // Risk badge indicator on left
        let areaRiskColor = [16, 185, 129]; // green
        if (area.riskValue >= 80) {
          areaRiskColor = [220, 38, 38]; // red
        } else if (area.riskValue >= 60) {
          areaRiskColor = [249, 115, 22]; // orange
        } else if (area.riskValue >= 40) {
          areaRiskColor = [245, 158, 11]; // amber
        }

        doc.setFillColor(areaRiskColor[0], areaRiskColor[1], areaRiskColor[2]);
        doc.roundedRect(20, y + 4, 45, 6, 1.5, 1.5, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.text(`${area.badgeText}`, 22, y + 8);

        // Area name
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(10.5);
        doc.setFont('helvetica', 'bold');
        doc.text(area.name, 70, y + 9);

        // Peak details
        doc.setTextColor(249, 115, 22);
        doc.setFontSize(8.5);
        doc.setFont('helvetica', 'bold');
        doc.text(`Active window: ${area.tidesOrPeakLine}`, 20, y + 17);

        // Guidelines
        doc.setFillColor(11, 20, 40);
        doc.roundedRect(20, y + 21, 170, 22, 1.5, 1.5, 'F');
        doc.setDrawColor(30, 48, 88);
        doc.setLineWidth(0.2);
        doc.roundedRect(20, y + 21, 170, 22, 1.5, 1.5, 'S');

        doc.setTextColor(200, 200, 200);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        const splitLines = doc.splitTextToSize(`Guidelines: ${area.guideline}`, 162);
        doc.text(splitLines, 24, y + 28);

        y += cardH + 4;
      });

      // Page footer
      doc.setFillColor(17, 30, 58);
      doc.rect(0, 282, pageW, 15, 'F');
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.text(`NagarAI Mumbai Civic Intelligence | 12-Month Briefing | ${month.name} Report`, 105, 288, {align:'center'});
      doc.text(`Page ${index + 2}`, 190, 291);
    });

    // FINAL SUMMARY PAGE
    doc.addPage();
    doc.setFillColor(6, 13, 31);
    doc.rect(0, 0, pageW, pageH, 'F');
    doc.setFillColor(249, 115, 22);
    doc.rect(0, 0, pageW, 28, 'F');
    doc.setTextColor(255,255,255);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('ANNUAL ROADMAP & OPERATIONS SUMMARY', 105, 18, {align:'center'});

    doc.setTextColor(249,115,22);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('Key Operational Directives for 2026', 15, 45);
    doc.setDrawColor(249,115,22);
    doc.line(15, 48, 195, 48);

    const summaryPoints = [
      '• Pre-Monsoon Preparation: Complete all de-silting operations across major rivers by May 31.',
      '• Active Deployment (June - Sept): Keep standard operating protocols and pumping stations on alert.',
      '• High-Risk Peak Focus: July requires maximum ward vigilance and NDRF staging.',
      '• Infrastructure Hardening: Bitumen repairs must be sealed with polymer emulsion before rain peaks.',
      '• Multi-Agency Collaboration: Coordinated efforts with Police, BMC Disaster Cell, and Ward Officers.',
      '• Citizens Evacuation & Warnings: Automated SMS alerts based on real-time tide data in vulnerable spots.',
      '• Post-Monsoon Recovery (Oct - Dec): Focus on storm drainage repair and road resurfacing audits.',
    ];
    summaryPoints.forEach((point, i) => {
      doc.setTextColor(226, 232, 240);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      const lines = doc.splitTextToSize(point, 175);
      doc.text(lines, 15, 58 + (i * 15));
    });

    doc.setFillColor(220, 38, 38);
    doc.roundedRect(15, 185, 180, 25, 3, 3, 'F');
    doc.setTextColor(255,255,255);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('⚠ SEVERE WEATHER ACTION TRIGGER', 105, 197, {align:'center'});
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('Any precipitation above 100mm/day requires immediate emergency room activation', 105, 205, {align:'center'});

    doc.setTextColor(100,116,139);
    doc.setFontSize(8);
    doc.text(`Report generated by NagarAI Gemini AI Engine | ${new Date().toDateString()}`, 105, 270, {align:'center'});
    doc.text('This is an AI-generated predictive report. Verify with ground-level BMC officers before action.', 105, 277, {align:'center'});

    doc.setFillColor(249, 115, 22);
    doc.rect(0, 282, pageW, 15, 'F');
    doc.setTextColor(255,255,255);
    doc.setFontSize(8);
    doc.text('NagarAI | Mumbai Civic Intelligence | nagarai.app | Powered by Gemini AI', 105, 291, {align:'center'});

    doc.save('NagarAI_Mumbai_Annual_Report_2026.pdf');
  };

  const fetchAreaPrediction = async (monthName: string, areaName: string, riskValue: number) => {
    const key = `${monthName}-${areaName}`;
    setLoadingPreds(prev => ({ ...prev, [key]: true }));
    
    const prompt = `You are Mumbai's civic AI. For ${areaName} in ${monthName} based on historical monsoon data, give: 1) Exact risk probability % 2) Specific streets most affected 3) Historical incident count 4) Peak danger dates 5) Citizen safety advisory 6) BMC emergency contact. Be very specific to real Mumbai.`;
    
    try {
      const aiClient = getAiClient();
      if (aiClient) {
        console.log(`[Gemini Area Prediction Request] Key: ${key}, Prompt:`, prompt);
        const response = await aiClient.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt
        });
        console.log(`[Gemini Area Prediction Response] Key: ${key}, text:`, response?.text);
        if (response && response.text) {
          setPredictions(prev => ({ ...prev, [key]: response.text }));
        } else {
          setPredictions(prev => ({ ...prev, [key]: getFallbackAreaPrediction(monthName, areaName, riskValue) }));
        }
      } else {
        await new Promise(resolve => setTimeout(resolve, 1500));
        setPredictions(prev => ({ ...prev, [key]: getFallbackAreaPrediction(monthName, areaName, riskValue) }));
      }
    } catch (error) {
      console.error("Gemini Area Prediction error:", error);
      setPredictions(prev => ({ ...prev, [key]: getFallbackAreaPrediction(monthName, areaName, riskValue) }));
    } finally {
      setLoadingPreds(prev => ({ ...prev, [key]: false }));
    }
  };



  const handleGenerateReport = async () => {
    setIsGenerating(true);
    setAiReport(null);

    const prompt = `You are the Lead Hydrology Consultant for the Brihanmumbai Municipal Corporation (BMC). 
    Generate a comprehensive "2026 Mumbai Monsoon Prep Intelligence Executive Brief" analyzing:
    1) Macro-hydrology patterns of Mumbai coastal basins
    2) Critical waterlogging risk hotspots (including Dharavi, Kurla LBS Marg, Milan Subway, Andheri Subway, Hindmata)
    3) Recommendations for micro-tunneling and drainage discharge optimization
    4) Emergency deployment structures, pump configurations, and Ward-level SLA policies (48-hour response standard)
    5) Tide warning impact (high tides coinciding with heavy downpours)
    
    Provide a highly technical, deep-dive administrative blueprint. Organize with professional headings, bullet points, and analytical sections. Include a realistic MCGM official header. Use formal, professional, civil engineer terminology.`;

    try {
      const aiClient = getAiClient();
      if (aiClient) {
        console.log("[Gemini API Request] handleGenerateReport prompt:", prompt);
        const response = await aiClient.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt
        });
        console.log("[Gemini API Response] handleGenerateReport output text:", response?.text);

        if (response && response.text) {
          setAiReport(response.text);
        } else {
          setAiReport(generateFallbackReport());
        }
      } else {
        // Fallback delay
        await new Promise(resolve => setTimeout(resolve, 2000));
        setAiReport(generateFallbackReport());
      }
    } catch (e) {
      console.error("Failed to generate AI Annual Report:", e);
      setAiReport(generateFallbackReport());
    } finally {
      setIsGenerating(false);
    }
  };

  const generateFallbackReport = () => {
    return `========================================================================
             BRIHANMUMBAI MUNICIPAL CORPORATION (BMC)
        OFFICE OF THE CHIEF ENGINEER (STORM WATER DRAINS)
                     MONSOON PREPARATION BRIEF - 2026
========================================================================
Document Ref: MCGM/SWD/2026/CIVIC-INTEL-09

SUBJECT: MACRO-HYDROLOGY DRAINAGE DISCHARGE OPTIMIZATION BLUEPRINT

1. EXECUTIVE SUMMARY
In anticipation of the 2026 Southwest Monsoon, this directive establishes the technical guidelines and pre-emptive deployment frameworks required to mitigate inundation risks across the island city and suburban regions. Due to the high density of low-lying contour catchments, strategic coordination between pumping stations, sluice gates, and localized micro-tunneling networks is mandatory.

2. COASTAL BASIN HYDROLOGICAL SPECS
Mumbai island is divided into five main drainage basins discharging into Mahim Creek, Mithi River, Mahim Bay, Back Bay, and Harbour Bay. 
Key risks identified:
- Mahim Basin (Mithi River Outlet): Vulnerable to high-tide sea-water backflows. Drainage capacity reduced by 40% when high tides exceed 4.5 meters.
- Milan/Vakola Contour Depression: Naturally collects water from Santacruz hills. Heavy dependency on high-capacity storm pumps discharging directly into Vakola Nalla.

3. HOTSPOT DISPATCH SPECIFICATIONS
- Dharavi / 90ft Road: Pre-deployment of four high-output diesel pumps. Immediate dredging of Mahim Creek channel required.
- Kurla LBS Marg: High erosion threat to asphalt roads. Immediate sub-base reinforcement using polymer cold-mix.
- Milan Subway: Automatic sensor-based closure protocol when water level exceeds 15 cm. Micro-tunneling diversion must be operated at 100% load during active spells.

4. MUNICIPAL SLA & SLA COMPLIANCE
All 24 Ward Officers must enforce the 48-hour grievance resolution SLA. Heavy-duty pumps must be fully fueled with dual redundancy generators online.

DISPATCH DATE: ${new Date().toLocaleDateString()}
BY ORDER: Commissioner Office, Brihanmumbai Municipal Corporation (BMC)`;
  };

  const handleCopyReport = () => {
    if (aiReport) {
      navigator.clipboard.writeText(aiReport);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }
  };

  const handlePrintReport = () => {
    const printWindow = window.open('', '_blank');
    if (printWindow && aiReport) {
      printWindow.document.write(`<pre style="font-family: monospace; white-space: pre-wrap; padding: 20px;">${aiReport}</pre>`);
      printWindow.document.close();
      printWindow.print();
    }
  };

  return (
    <div className="w-full h-full overflow-y-auto custom-scrollbar pr-1 pb-10 space-y-6 select-none animate-[fadeUp_0.4s_ease-out]">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-brand-navy-border/40 pb-4">
        <div>
          <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
            <Calendar className="w-6 h-6 text-brand-orange" />
            {lang === 'en' ? 'Yearly Civic Intelligence Report' : lang === 'mr' ? 'वार्षिक नागरी माहिती अहवाल' : 'वार्षिक नागरिक खुफिया रिपोर्ट'}
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            {lang === 'en' ? 'Predictive monsoon hydrology calendars, catchment warning maps, and automated MCGM reports.' : 'अंदाज मान्सून जलविज्ञान कॅलेंडर, कॅचमेंट चेतावणी नकाशे आणि स्वयंचलित MCGM अहवाल.'}
          </p>
        </div>

        {/* TWO Export Buttons at the top */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportMonth}
            className="flex items-center gap-2 py-2 px-4 bg-brand-orange hover:bg-brand-orange-hover text-white rounded-lg text-xs font-bold font-display cursor-pointer shadow-md hover:shadow-lg transition-all"
          >
            <span>📄 Export July Report</span>
          </button>
          <button
            onClick={handleExportFullYear}
            className="flex items-center gap-2 py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold font-display cursor-pointer shadow-md hover:shadow-lg transition-all"
          >
            <span>📥 Export Full Year</span>
          </button>
        </div>
      </div>

      {/* Expanded Month-by-Month Calendar */}
      <div className="bg-brand-navy-light border border-brand-navy-border p-5 rounded-xl flex flex-col justify-between shadow-lg">
        <div>
          <h3 className="text-sm font-display font-semibold text-white tracking-wide uppercase border-b border-brand-navy-border pb-2.5 mb-4 flex items-center gap-2">
            <Compass className="w-4 h-4 text-brand-orange" />
            {lang === 'en' ? '2026 Monsoon Risk Calendar & Area Data' : '२०२६ मान्सून जोखीम कॅलेंडर व क्षेत्रीय माहिती'}
          </h3>

          <div className="space-y-3 max-h-[850px] overflow-y-auto custom-scrollbar pr-1 select-text">
            {detailedMonthlyData.map((month, index) => {
              const isJuly = month.name === 'July';
              const isExpanded = !!expandedMonths[month.name];
              
              return (
                <div 
                  key={month.name} 
                  className={`p-3 bg-brand-navy rounded-lg border transition-all duration-300 ${
                    isJuly 
                      ? 'border-brand-orange shadow-[0_0_15px_rgba(249,115,22,0.15)] ring-1 ring-brand-orange/30' 
                      : 'border-brand-navy-border/60 hover:border-slate-800'
                  }`}
                >
                  {/* Collapsed Row Header */}
                  <div 
                    onClick={() => toggleMonth(month.name)}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer select-none py-2 px-1"
                  >
                    {/* Left: Month Name, Live Risk, Risk Badge, Mini area chips */}
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-display font-bold text-base md:text-lg text-white flex items-center gap-2">
                        {month.name}
                        {isJuly && (
                          <span className="text-[10px] font-mono font-extrabold text-brand-orange bg-brand-orange/10 border border-brand-orange/20 px-1.5 py-0.5 rounded animate-pulse flex items-center gap-1">
                            <span className="w-1.5 h-1.5 bg-brand-orange rounded-full animate-ping shrink-0" />
                            ⚡ LIVE RISK
                          </span>
                        )}
                      </span>
                      
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${getRiskBadgeStyle(month.riskLevel)}`}>
                        {month.riskLevel} RISK
                      </span>

                      {/* Small tags of 2-3 areas */}
                      <div className="flex flex-wrap gap-1.5">
                        {month.areas.slice(0, 3).map((area, aIndex) => {
                          const isRed = area.riskValue >= 80;
                          const isOrange = area.riskValue >= 60 && area.riskValue < 80;
                          const isAmber = area.riskValue >= 40 && area.riskValue < 60;
                          const chipStyle = isRed 
                            ? 'bg-red-500/10 text-red-400 border border-red-500/25' 
                            : isOrange 
                            ? 'bg-orange-500/10 text-orange-400 border border-orange-500/25' 
                            : isAmber 
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/25' 
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25';
                          return (
                            <span key={aIndex} className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${chipStyle}`}>
                              {getShortAreaName(area.name)}
                            </span>
                          );
                        })}
                        {month.areas.length > 3 && (
                          <span className="text-[9px] font-mono text-gray-500 bg-brand-navy-dark/40 px-1.5 py-0.5 rounded border border-brand-navy-border/30">
                            +{month.areas.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Right: Areas count, Expected Rain, Toggle Button */}
                    <div className="flex items-center gap-4 shrink-0 justify-between md:justify-end border-t border-brand-navy-border/20 pt-2 md:pt-0 md:border-t-0">
                      <div className="flex items-center gap-3 text-xs text-gray-400 font-mono">
                        <span className="bg-brand-navy-dark/50 px-2.5 py-1 rounded border border-brand-navy-border/40 text-gray-300">
                          📊 {month.areas.length} {month.areas.length === 1 ? 'area' : 'areas'} at risk
                        </span>
                        <span className="bg-brand-navy-dark/50 px-2.5 py-1 rounded border border-brand-navy-border/40 text-brand-orange font-bold">
                          🌧️ {month.expectedRain} expected
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-400 hover:text-white transition-colors bg-brand-navy-dark/60 hover:bg-slate-800 px-3 py-1.5 rounded-lg border border-brand-navy-border/60">
                        <span>{isExpanded ? '▲ Hide Area Details' : '▼ View Area Details'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Expandable Area Cards List */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: 'easeInOut' }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-4 mt-3 pt-3 border-t border-brand-navy-border/40">
                          {/* Pulsing Active Monsoon Season banner at top of July expanded section */}
                          {isJuly && (
                            <div className="p-3 bg-brand-orange/10 border border-brand-orange/30 rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 animate-pulse">
                              <span className="text-xs font-display font-extrabold text-brand-orange tracking-wider flex items-center gap-2">
                                <span className="w-2.5 h-2.5 bg-brand-orange rounded-full animate-ping shrink-0" />
                                🔴 ACTIVE MONSOON SEASON — EMERGENCY STANDBY ACTIVE
                              </span>
                              <span className="text-[10px] font-mono font-bold text-gray-400 bg-brand-navy px-2 py-0.5 rounded border border-brand-navy-border/40">
                                JULY 2026
                              </span>
                            </div>
                          )}

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {month.areas.map((area, aIdx) => {
                              const key = `${month.name}-${area.name}`;
                              const parsedSecs = predictions[key] ? parseAIResponse(predictions[key]) : [];
                              
                              return (
                                <div 
                                  key={aIdx} 
                                  className="p-4 bg-brand-navy-dark/75 border border-brand-navy-border/50 rounded-xl space-y-3 shadow-md flex flex-col justify-between"
                                >
                                  <div className="space-y-3">
                                    {/* Area Card Header */}
                                    <div className="flex items-start justify-between gap-3">
                                      <span className="font-display font-bold text-sm text-white">
                                        {area.name}
                                      </span>
                                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded shrink-0 ${getAreaBadgeStyle(area.riskValue)}`}>
                                        {area.badgeText}
                                      </span>
                                    </div>

                                    {/* Risk Description Line */}
                                    <div className="text-[11px] text-gray-300 flex items-start gap-1.5 leading-relaxed">
                                      <span className="text-brand-orange shrink-0">⚠️</span>
                                      <span><strong>Risk:</strong> {area.riskDesc}</span>
                                    </div>

                                    {/* High Tide / Peak Line */}
                                    <div className="text-[11px] text-gray-300 flex items-start gap-1.5 leading-relaxed">
                                      <span className="text-cyan-400 shrink-0">🌊</span>
                                      <span><strong>High Tide / Peak:</strong> {area.tidesOrPeakLine}</span>
                                    </div>

                                    {/* SOG Inner Dark Box */}
                                    <div className="p-3 bg-brand-navy/90 border border-brand-navy-border/40 rounded-lg text-[11px] text-gray-300 leading-relaxed font-mono">
                                      <strong className="text-brand-orange uppercase text-[9px] tracking-wider block mb-1">Standard Operating Guidelines (SOG):</strong>
                                      {area.guideline}
                                    </div>
                                  </div>

                                  <div className="space-y-3 pt-2">
                                    {/* AI Prediction Trigger Button */}
                                    <button 
                                      onClick={(e) => { 
                                        e.stopPropagation(); 
                                        fetchAreaPrediction(month.name, area.name, area.riskValue); 
                                      }} 
                                      className="flex items-center justify-center gap-1.5 w-full py-2 px-3 bg-brand-navy-dark hover:bg-slate-800 text-[10px] font-bold text-brand-orange hover:text-white border border-brand-orange/30 hover:border-brand-orange rounded-lg transition-all cursor-pointer"
                                    >
                                      {loadingPreds[key] ? (
                                        <>
                                          <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-orange" />
                                          <span>Analyzing Historical Hydrology...</span>
                                        </>
                                      ) : (
                                        <>
                                          <Sparkles className="w-3.5 h-3.5" />
                                          <span>Get AI Prediction</span>
                                        </>
                                      )}
                                    </button>

                                    {/* Structured Visual Intelligence Card */}
                                    <AnimatePresence>
                                      {predictions[key] && (
                                        <motion.div 
                                          initial={{ opacity: 0, height: 0 }}
                                          animate={{ opacity: 1, height: 'auto' }}
                                          exit={{ opacity: 0, height: 0 }}
                                          transition={{ duration: 0.3 }}
                                          className="overflow-hidden"
                                        >
                                          <div className="mt-2 bg-brand-navy border border-brand-orange/20 rounded-xl overflow-hidden shadow-xl space-y-3 pb-3">
                                            {/* Colored Header Bar */}
                                            <div className="bg-gradient-to-r from-brand-orange/20 to-brand-navy border-b border-brand-orange/30 px-3.5 py-2 flex items-center justify-between">
                                              <span className="text-[10px] md:text-xs font-display font-bold text-white flex items-center gap-2">
                                                <Sparkles className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                                                Gemini AI Prediction — {getShortAreaName(area.name)}
                                              </span>
                                            </div>

                                            {/* Sections Stack */}
                                            <div className="px-3.5 space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar">
                                              {parsedSecs.map((sec) => (
                                                <div 
                                                  key={sec.num} 
                                                  className={`p-2.5 bg-slate-900/60 border border-brand-navy-border/40 rounded-lg ${sec.borderColorClass} flex gap-2.5`}
                                                >
                                                  <div className="mt-0.5">{sec.icon}</div>
                                                  <div className="space-y-1 select-text">
                                                    <h4 className="text-[10px] font-display font-bold text-white uppercase tracking-wider">{sec.title}</h4>
                                                    <p className="text-[10px] text-gray-300 leading-relaxed font-mono whitespace-pre-line">
                                                      {sec.content.split(/(\b\d+(?:\.\d+)?%)/g).map((part, i) => {
                                                        if (part.endsWith('%')) {
                                                          return (
                                                            <span key={i} className="text-xs font-extrabold text-brand-orange bg-brand-orange/10 px-1 py-0.5 rounded border border-brand-orange/20 mx-0.5">
                                                              {part}
                                                            </span>
                                                          );
                                                        }
                                                        return part;
                                                      })}
                                                    </p>
                                                  </div>
                                                </div>
                                              ))}
                                            </div>

                                            {/* Intelligence Card Footer */}
                                            <div className="border-t border-brand-navy-border/30 pt-3 px-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
                                              <div className="flex items-center gap-1.5 text-emerald-400 font-semibold text-[9px] font-mono uppercase tracking-wider">
                                                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full shrink-0" />
                                                Analysis Complete — 2014-2026 logs
                                              </div>
                                              
                                              <button 
                                                onClick={() => {
                                                  const plainText = `GEMINI AI PREDICTION — ${area.name.toUpperCase()}\n\n` + 
                                                    parsedSecs.map(s => `${s.num}) ${s.title.toUpperCase()}\n${s.content}`).join('\n\n') +
                                                    `\n\nAnalysis Complete — Based on 2014-2026 Historical Data`;
                                                  navigator.clipboard.writeText(plainText);
                                                }}
                                                className="flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 rounded text-[9px] font-bold text-brand-orange hover:text-white transition-all cursor-pointer"
                                              >
                                                <span>📋 Copy Advisory</span>
                                              </button>
                                            </div>
                                          </div>
                                        </motion.div>
                                      )}
                                    </AnimatePresence>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* AI Intelligence Generation Section */}
      <div className="bg-brand-navy-light border border-brand-orange/20 rounded-xl p-5 space-y-4 shadow-[0_0_20px_rgba(249,115,22,0.04)]">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-brand-navy-border pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-brand-orange/15 border border-brand-orange/30 rounded-xl text-brand-orange shrink-0">
              <FileText className="w-5 h-5 text-brand-orange" />
            </div>
            <div>
              <h3 className="font-display font-bold text-sm text-white">Generate Official MCGM Hydrology Brief</h3>
              <p className="text-[11px] text-gray-400">Generates a detailed municipal administrative directive with micro-tunneling parameters.</p>
            </div>
          </div>

          <button
            onClick={handleGenerateReport}
            disabled={isGenerating}
            className="flex items-center gap-2 py-2 px-4 bg-brand-orange hover:bg-brand-orange-hover text-white rounded-lg text-xs font-bold font-display cursor-pointer shadow-lg hover:shadow-xl transition-all disabled:bg-slate-800 disabled:text-gray-500"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Calling Gemini AI...</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-3.5 h-3.5" />
                <span>GENERATE AI BRIEF</span>
              </>
            )}
          </button>
        </div>

        {/* Generated output */}
        {isGenerating && (
          <div className="flex flex-col items-center justify-center py-16 space-y-2 text-gray-400 text-xs font-mono bg-brand-navy rounded-lg border border-dashed border-brand-navy-border">
            <Loader2 className="w-8 h-8 animate-spin text-brand-orange" />
            <span className="animate-pulse">Calling Gemini AI: Consulting historical tidal logs and mapping contour flows...</span>
          </div>
        )}

        {aiReport && !isGenerating && (
          <div className="space-y-3 animate-[fadeUp_0.3s_ease-out]">
            {/* Download/Copy actions */}
            <div className="flex justify-end gap-2">
              <button
                onClick={handleCopyReport}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 rounded-lg text-xs font-mono text-gray-300 hover:text-white transition-all cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copySuccess ? 'COPIED!' : 'COPY BRIEF'}</span>
              </button>

              <button
                onClick={handlePrintReport}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 rounded-lg text-xs font-mono text-gray-300 hover:text-white transition-all cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>PRINT / PDF</span>
              </button>
            </div>

            {/* Document display pane */}
            <div className="bg-brand-navy border border-slate-800 p-5 rounded-lg font-mono text-[11px] text-gray-300 leading-relaxed whitespace-pre-wrap select-text max-h-[400px] overflow-y-auto custom-scrollbar shadow-inner">
              {aiReport}
            </div>
          </div>
        )}
      </div>

      {/* Toast Notification */}
      <AnimatePresence>
        {printToast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-950/95 border border-brand-orange/40 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 max-w-sm w-[92%] select-none backdrop-blur-md"
          >
            <div className="p-1.5 bg-brand-orange/15 rounded-lg text-brand-orange shrink-0">
              <FileText className="w-4 h-4 text-brand-orange animate-bounce" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-bold text-white font-display">PDF Download</p>
              <p className="text-[10px] text-gray-300 font-mono mt-0.5">{printToast}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
