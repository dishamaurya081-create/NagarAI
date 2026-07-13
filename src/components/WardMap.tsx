import React, { useState } from 'react';
import { ArrowRight, Globe, Navigation, Compass, MapPin, Activity, PhoneCall, HeartPulse, ShieldAlert, Crosshair, HelpCircle, Loader2 } from 'lucide-react';
import { WardPin, MAP_PINS, Page, MUMBAI_WARDS } from '../types';
import { MAP_PIN_TRANSLATIONS, Language } from '../utils/translations';
import mumbaiSatelliteTexture from '../assets/images/mumbai_satellite_texture_1782558405322.jpg';

interface WardMapProps {
  onSelectPinForReport: (pin: WardPin) => void;
  setActivePage: (page: Page) => void;
  t: any;
  lang: Language;
}

// Help station contact details for Wards of Mumbai
const WARD_HELP_STATIONS: Record<string, { office: string; phone: string; shelter: string; hospital: string }> = {
  'GN': { office: 'G/North Ward Office (Dadar/Dharavi)', phone: '022-24397888', shelter: 'Dadar Municipal Community Center', hospital: 'Sion Hospital (022-24076381)' },
  'KE': { office: 'K/East Ward Office (Andheri East)', phone: '022-26847000', shelter: 'Andheri East Municipal Grounds', hospital: 'Cooper Hospital (022-26207229)' },
  'KW': { office: 'K/West Ward Office (Andheri West)', phone: '022-26239131', shelter: 'Juhu BMC Sports Complex Center', hospital: 'Cooper Hospital (022-26207229)' },
  'L': { office: 'L Ward Office (Kurla)', phone: '022-26505103', shelter: 'Kurla West Municipal High School', hospital: 'LTMG Sion Hospital (022-24076381)' },
  'MW': { office: 'M/West Ward Office (Chembur)', phone: '022-25225000', shelter: 'Chembur East Civic Shelter', hospital: 'Shatabdi Municipal Hospital' },
  'HW': { office: 'H/West Ward Office (Bandra West)', phone: '022-26422311', shelter: 'Bandra Reclamation Emergency Camp', hospital: 'Bhabha Hospital (022-26422775)' },
  'GS': { office: 'G/South Ward Office (Worli)', phone: '022-24224000', shelter: 'Worli Sea Face Shelter Hub', hospital: 'KEM Hospital (022-24107000)' },
  'S': { office: 'S Ward Office (Vikhroli/Bhandup)', phone: '022-25947500', shelter: 'Bhandup Civic Hall grounds', hospital: 'Shatabdi Hospital' },
  'PS': { office: 'P/South Ward Office (Goregaon)', phone: '022-28721186', shelter: 'Goregaon West Transit Shelter', hospital: 'Siddharth Municipal Hospital' },
  'PN': { office: 'P/North Ward Office (Malad)', phone: '022-28826000', shelter: 'Malad East Civic Ground', hospital: 'MW Desai Municipal Hospital' },
  'T': { office: 'T Ward Office (Mulund)', phone: '022-25645289', shelter: 'Mulund West Community Hall', hospital: 'MT Agarwal Hospital' },
  'RC': { office: 'R/Central Ward Office (Borivali)', phone: '022-28946000', shelter: 'Borivali Civic Care Center', hospital: 'Bhagwati Hospital (022-28926229)' },
  'FN': { office: 'F/North Ward Office (Sion East)', phone: '022-24024353', shelter: 'Sion West Relief Camp', hospital: 'Sion Hospital (022-24076381)' },
  'HE': { office: 'H/East Ward Office (Bandra East)', phone: '022-26182211', shelter: 'Santacruz East High School', hospital: 'V.N. Desai Municipal Hospital' },
};

const MUMBAI_MANUAL_AREAS = [
  { name: 'Borivali', lat: 19.2307, lng: 72.8567 },
  { name: 'Malad', lat: 19.1874, lng: 72.8484 },
  { name: 'Andheri', lat: 19.1136, lng: 72.8697 },
  { name: 'Bandra', lat: 19.0544, lng: 72.8402 },
  { name: 'Kurla', lat: 19.0726, lng: 72.8845 },
  { name: 'Chembur', lat: 19.0622, lng: 72.8974 },
  { name: 'Dadar', lat: 19.0178, lng: 72.8478 },
  { name: 'Colaba', lat: 18.9067, lng: 72.8147 },
  { name: 'Thane', lat: 19.2183, lng: 72.9781 },
  { name: 'Navi Mumbai', lat: 19.0330, lng: 73.0297 }
];

export default function WardMap({ onSelectPinForReport, setActivePage, t, lang }: WardMapProps) {
  const [activeFilter, setActiveFilter] = useState<'all' | 'critical' | 'medium' | 'safe' | 'flood' | 'potholes' | 'lights' | 'water'>('all');
  const [selectedPin, setSelectedPin] = useState<WardPin | null>(null);

  // Danger Geolocation Finder states
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [nearbyDangers, setNearbyDangers] = useState<Array<{
    id: string;
    name: string;
    wardCode: string;
    description: string;
    riskLevel: 'Critical' | 'Medium' | 'Low';
    riskPercentage: number;
    issueType: 'flood' | 'pothole' | 'lights' | 'garbage' | 'water';
    distance: number;
    walkTime: number;
    driveTime: number;
    tag: '📊 HISTORICAL DATA' | '🧑 CITIZEN REPORTED';
    originalPin: WardPin;
  }>>([]);
  const [showDangerDrawer, setShowDangerDrawer] = useState<boolean>(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [manualAreaName, setManualAreaName] = useState<string | null>(null);

  // Map coordinates (standard viewport focus)
  const currentX = 50;
  const currentY = 80;
  const currentWidth = 470;
  const currentHeight = 720;

  // GIS Lat/Lng Formula mapping
  const getLatLng = (x: number, y: number) => {
    // Top (y = 80) is Lat = 19.26 N, Bottom (y = 800) is Lat = 18.89 N
    // Left (x = 50) is Lon = 72.75 E, Right (x = 520) is Lon = 72.94 E
    const lat = 19.26 - ((y - 80) / 720) * (19.26 - 18.89);
    const lng = 72.75 + ((x - 50) / 470) * (72.94 - 72.75);
    return { lat, lng };
  };

  // Convert lat/lng to SVG local (x, y)
  const getXY = (lat: number, lng: number) => {
    const y = 80 + ((19.26 - lat) / (19.26 - 18.89)) * 720;
    const x = 50 + ((lng - 72.75) / (72.94 - 72.75)) * 470;
    return { x, y };
  };

  // Haversine formula to compute actual km distance
  const calculateHaversine = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Earth radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Find nearest ward based on coordinates
  const findNearestWard = (clickX: number, clickY: number) => {
    let minDistance = Infinity;
    let nearestPin = MAP_PINS[0];
    for (const pin of MAP_PINS) {
      const dist = Math.sqrt((pin.x - clickX) ** 2 + (pin.y - clickY) ** 2);
      if (dist < minDistance) {
        minDistance = dist;
        nearestPin = pin;
      }
    }
    return MUMBAI_WARDS.find(w => w.code === nearestPin.wardCode) || MUMBAI_WARDS[0];
  };

  // Filter Pins based on active category
  const filteredPins = MAP_PINS.filter(pin => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'critical') return pin.riskLevel === 'Critical';
    if (activeFilter === 'medium') return pin.riskLevel === 'Medium';
    if (activeFilter === 'safe') return pin.riskLevel === 'Low';
    if (activeFilter === 'flood') return pin.issueType === 'flood';
    if (activeFilter === 'potholes') return pin.issueType === 'pothole';
    if (activeFilter === 'lights') return pin.issueType === 'lights';
    if (activeFilter === 'water') return pin.issueType === 'water';
    return true;
  });

  const getPinColorDetails = (level: 'Critical' | 'Medium' | 'Low') => {
    if (level === 'Critical') return { fill: '#ef4444' };
    if (level === 'Medium') return { fill: '#f59e0b' };
    return { fill: '#10b981' };
  };

  const handlePinClick = (pin: WardPin, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedPin(pin);
  };

  const handleReportAction = (pin: WardPin) => {
    onSelectPinForReport(pin);
    setActivePage('report');
  };

  const runCalculateNearby = (lat: number, lon: number, areaName?: string) => {
    console.log(`[Geolocation Proximity Audit] User coordinates retrieved: Lat ${lat}, Lng ${lon} ${areaName ? `(Manual Area: ${areaName})` : ''}`);
    
    let citizenReports: any[] = [];
    try {
      const storedUserReports = localStorage.getItem('nagarai_user_reports') || localStorage.getItem('nagarai_reports');
      if (storedUserReports) {
        const parsed = JSON.parse(storedUserReports);
        if (Array.isArray(parsed)) {
          citizenReports = parsed;
        }
      }
    } catch (e) {
      console.warn("Error reading user reports for proximity merge:", e);
    }

    // Convert static historical pins
    const historicalList = MAP_PINS.map(pin => {
      const pinGPS = getLatLng(pin.x, pin.y);
      const dist = calculateHaversine(lat, lon, pinGPS.lat, pinGPS.lng);
      console.log(`[Geolocation Distance] Distance to '${pin.name}': ${dist.toFixed(3)} km. (Pin GPS: Lat ${pinGPS.lat.toFixed(4)}, Lng ${pinGPS.lng.toFixed(4)})`);
      const walkTime = Math.round((dist / 5) * 60);
      const driveTime = Math.round((dist / 30) * 60);
      return {
        id: pin.id,
        name: pin.name,
        wardCode: pin.wardCode,
        description: pin.description,
        riskLevel: pin.riskLevel,
        riskPercentage: pin.riskPercentage,
        issueType: pin.issueType,
        distance: dist,
        walkTime: walkTime > 0 ? walkTime : 1,
        driveTime: driveTime > 0 ? driveTime : 1,
        tag: '📊 HISTORICAL DATA' as const,
        originalPin: pin
      };
    });

    // Filter and convert user citizen reports that have lat/lng
    const citizenList = citizenReports
      .filter(report => report.lat !== undefined && report.lng !== undefined)
      .map(report => {
        const dist = calculateHaversine(lat, lon, report.lat, report.lng);
        const walkTime = Math.round((dist / 5) * 60);
        const driveTime = Math.round((dist / 30) * 60);
        
        let riskLevel: 'Critical' | 'Medium' | 'Low' = 'Medium';
        if (report.severity === 'Critical') riskLevel = 'Critical';
        else if (report.severity === 'Low') riskLevel = 'Low';
        
        const mockPin: WardPin = {
          id: report.id,
          name: `${report.issueType} near ${report.landmark}`,
          wardCode: report.wardCode,
          riskLevel: riskLevel,
          riskPercentage: report.status === 'Critical' ? 90 : (report.status === 'Resolved' ? 10 : 50),
          issueType: report.issueType.toLowerCase().includes('flood') ? 'flood' 
                     : report.issueType.toLowerCase().includes('water') ? 'water'
                     : report.issueType.toLowerCase().includes('pothole') ? 'pothole'
                     : report.issueType.toLowerCase().includes('light') ? 'lights'
                     : 'garbage',
          x: getXY(report.lat, report.lng).x,
          y: getXY(report.lat, report.lng).y,
          description: `${report.description}. Reporter: ${report.reporterName || 'Citizen'}. Status: ${report.status}.`
        };

        return {
          id: report.id,
          name: `${report.issueType} near ${report.landmark}`,
          wardCode: report.wardCode,
          description: report.description,
          riskLevel: riskLevel,
          riskPercentage: report.severity === 'Critical' ? 92 : 55,
          issueType: mockPin.issueType,
          distance: dist,
          walkTime: walkTime > 0 ? walkTime : 1,
          driveTime: driveTime > 0 ? driveTime : 1,
          tag: '🧑 CITIZEN REPORTED' as const,
          originalPin: mockPin
        };
      });

    // Merge and sort
    const merged = [...historicalList, ...citizenList].sort((a, b) => a.distance - b.distance);
    console.log("[Geolocation Proximity Audit] Sorted merged dangers by calculated distance:", merged.map(item => `${item.name} (${item.tag}): ${item.distance.toFixed(3)} km`));

    setNearbyDangers(merged);
    setUserLocation({ lat, lng: lon });
    if (areaName) {
      setManualAreaName(areaName);
    } else {
      setManualAreaName(null);
    }
    setShowDangerDrawer(true);
    setIsLocating(false);
  };

  // Geolocation risk sorting (Haversine distance)
  const handleFindDangersNearMe = () => {
    setIsLocating(true);
    setGpsError(null);
    setManualAreaName(null);
    
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          // Print the raw coords object to console immediately after getCurrentPosition resolves
          console.log("[Geolocation API Success] coords:", {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            altitude: position.coords.altitude,
            heading: position.coords.heading,
            speed: position.coords.speed,
            timestamp: position.timestamp
          });
          
          setGpsError(null);
          runCalculateNearby(position.coords.latitude, position.coords.longitude);
        },
        (error) => {
          console.warn("Geolocation failure, falling back to Mumbai center:", error);
          setGpsError("⚠️ GPS permission denied/unavailable — showing Mumbai center as fallback");
          // Fallback coordinate: Bandra Station (19.0544, 72.8402)
          runCalculateNearby(19.0544, 72.8402);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      setGpsError("⚠️ GPS permission denied/unavailable — showing Mumbai center as fallback");
      runCalculateNearby(19.0544, 72.8402);
    }
  };

  const handleManualAreaSelect = (areaName: string) => {
    if (!areaName) {
      setManualAreaName(null);
      return;
    }
    const area = MUMBAI_MANUAL_AREAS.find(a => a.name === areaName);
    if (area) {
      runCalculateNearby(area.lat, area.lng, area.name);
    }
  };

  // Danger badge renderer
  const renderDangerBadge = (level: 'Critical' | 'Medium' | 'Low', risk: number) => {
    if (level === 'Critical' && risk >= 85) {
      return (
        <span className="text-[10px] bg-red-500/15 text-red-400 font-bold px-2 py-0.5 rounded border border-red-500/30 flex items-center gap-1 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.2)]">
          <span className="w-1.5 h-1.5 bg-red-500 rounded-full" />
          EXTREME DANGER
        </span>
      );
    }
    if (level === 'Critical' || risk >= 60) {
      return (
        <span className="text-[10px] bg-orange-500/15 text-orange-400 font-bold px-2 py-0.5 rounded border border-orange-500/25 flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-ping" />
          HIGH RISK
        </span>
      );
    }
    if (level === 'Medium') {
      return (
        <span className="text-[10px] bg-amber-500/10 text-amber-400 font-bold px-2 py-0.5 rounded border border-amber-500/20 flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
          MODERATE RISK
        </span>
      );
    }
    return (
      <span className="text-[10px] bg-emerald-500/10 text-emerald-400 font-bold px-2 py-0.5 rounded border border-emerald-500/20 flex items-center gap-1">
        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
        LOW RISK
      </span>
    );
  };

  const filterOptions = [
    { id: 'all', label: t.filterAll || 'All', color: 'bg-blue-600 border-blue-600 text-white font-semibold shadow-[0_0_12px_rgba(37,99,235,0.4)]' },
    { id: 'critical', label: t.filterCritical || 'Critical', color: 'border-rose-500/30 text-rose-400 bg-rose-500/5 hover:bg-rose-500/10' },
    { id: 'medium', label: t.filterMedium || 'Medium', color: 'border-amber-500/30 text-amber-400 bg-amber-500/5 hover:bg-amber-500/10' },
    { id: 'safe', label: t.filterSafe || 'Safe', color: 'border-emerald-500/30 text-emerald-400 bg-emerald-500/5 hover:bg-emerald-500/10' },
    { id: 'flood', label: t.filterWaterlogging || 'Flood', color: 'border-blue-500/30 text-blue-400 bg-blue-500/5 hover:bg-blue-500/10' },
    { id: 'potholes', label: t.filterPotholes || 'Potholes', color: 'border-yellow-500/30 text-yellow-400 bg-yellow-500/5 hover:bg-yellow-500/10' },
    { id: 'lights', label: t.filterLights || 'Lights', color: 'border-purple-500/30 text-purple-400 bg-purple-500/5 hover:bg-purple-500/10' },
    { id: 'water', label: t.filterWater || 'Water Shortage', color: 'border-cyan-500/30 text-cyan-400 bg-cyan-500/5 hover:bg-cyan-500/10' },
  ];

  const getFilterClass = (id: string, color: string) => {
    const isActive = activeFilter === id;
    if (isActive) {
      if (id === 'all') return 'bg-blue-600 text-white border-blue-600 font-semibold px-4 py-1.5 rounded-full text-xs cursor-pointer shadow-[0_0_12px_rgba(37,99,235,0.4)] transition-all';
      if (id === 'critical') return 'bg-rose-600 text-white border-rose-600 font-semibold px-4 py-1.5 rounded-full text-xs cursor-pointer shadow-[0_0_12px_rgba(244,63,94,0.4)] transition-all';
      if (id === 'medium') return 'bg-amber-600 text-white border-amber-600 font-semibold px-4 py-1.5 rounded-full text-xs cursor-pointer shadow-[0_0_12px_rgba(245,158,11,0.4)] transition-all';
      if (id === 'safe') return 'bg-emerald-600 text-white border-emerald-600 font-semibold px-4 py-1.5 rounded-full text-xs cursor-pointer shadow-[0_0_12px_rgba(16,185,129,0.4)] transition-all';
      if (id === 'flood') return 'bg-blue-500 text-white border-blue-500 font-semibold px-4 py-1.5 rounded-full text-xs cursor-pointer shadow-[0_0_12px_rgba(59,130,246,0.4)] transition-all';
      if (id === 'potholes') return 'bg-yellow-500 text-slate-950 border-yellow-500 font-bold px-4 py-1.5 rounded-full text-xs cursor-pointer shadow-[0_0_12px_rgba(234,179,8,0.4)] transition-all';
      if (id === 'lights') return 'bg-purple-600 text-white border-purple-600 font-semibold px-4 py-1.5 rounded-full text-xs cursor-pointer shadow-[0_0_12px_rgba(147,51,234,0.4)] transition-all';
      if (id === 'water') return 'bg-cyan-600 text-white border-cyan-600 font-semibold px-4 py-1.5 rounded-full text-xs cursor-pointer shadow-[0_0_12px_rgba(6,182,212,0.4)] transition-all';
    }
    return `${color} border px-4 py-1.5 rounded-full text-xs cursor-pointer transition-all duration-200`;
  };

  // Paths representing coastal and administrative outlines of Mumbai
  const mumbaiPathD = "M 110,100 L 112,130 Q 105,170 115,200 Q 105,230 115,260 Q 100,310 118,340 Q 95,380 110,420 Q 115,470 125,510 Q 145,530 135,555 Q 180,585 130,640 Q 125,665 145,680 Q 130,715 142,735 Q 132,745 130,755 Q 160,775 180,785 L 185,792 L 192,770 Q 205,730 215,680 Q 235,630 255,595 Q 295,560 330,560 Q 355,530 350,480 Q 335,410 345,340 Q 355,270 350,180 Q 360,130 355,100 Z";
  const thanePathD = "M 370,100 L 500,100 L 500,780 L 330,780 Q 300,750 310,710 Q 320,680 345,630 L 390,560 Q 395,450 375,340 Q 365,220 370,100";

  return (
    <div className="w-full animate-[fadeUp_0.4s_ease-out] select-none flex flex-col h-full relative">
      
      {/* Filters Header row */}
      <div className="bg-slate-950/45 backdrop-blur-md rounded-xl border border-brand-navy-border p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4 shrink-0 overflow-x-auto custom-scrollbar">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-mono font-bold text-gray-400 uppercase tracking-widest">{t.filters || 'FILTERS:'}</span>
          <div className="flex flex-wrap items-center gap-2">
            {filterOptions.map(option => (
              <button
                key={option.id}
                onClick={() => {
                  setActiveFilter(option.id as any);
                  setSelectedPin(null);
                }}
                className={getFilterClass(option.id, option.color)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Satellite Map and Danger Finder buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleFindDangersNearMe}
            disabled={isLocating}
            className="flex items-center gap-1.5 px-3 py-2 bg-brand-orange hover:bg-brand-orange-hover text-white rounded-lg text-xs font-bold font-display transition-all duration-200 cursor-pointer shadow-[0_4px_12px_rgba(249,115,22,0.15)] disabled:bg-slate-800 disabled:text-gray-500 shrink-0"
          >
            {isLocating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Locating GPS...</span>
              </>
            ) : (
              <>
                <Crosshair className="w-3.5 h-3.5" />
                <span>Find Dangers Near Me</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2 px-3 py-2 bg-emerald-950/40 text-emerald-400 border border-emerald-800/50 rounded-lg font-mono text-[10px] font-bold tracking-wider shrink-0">
            <Globe className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '3s' }} />
            <span>HYBRID SATELLITE</span>
          </div>
        </div>
      </div>

      {/* Large Map Stage */}
      <div className="w-full h-[520px] lg:h-[600px] relative rounded-xl bg-slate-950 overflow-hidden border border-brand-navy-border flex items-center justify-center select-none">
        
        {/* Click Instruction HUD Tag */}
        <div className="absolute top-4 left-4 z-10 bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-800/80 text-[10px] font-mono text-gray-400 pointer-events-none flex items-center gap-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.2)]">
          <Compass className="w-3.5 h-3.5 text-brand-orange animate-spin" style={{ animationDuration: '6s' }} />
          <span>Interactive GIS Map: Select active risk hotspots to view municipal SOGs</span>
        </div>

        {/* Scale Ruler HUD */}
        <div className="absolute bottom-4 left-4 z-10 bg-slate-950/80 backdrop-blur-md px-2.5 py-1.5 rounded border border-slate-800 text-[9px] font-mono text-gray-400 flex flex-col gap-1 pointer-events-none">
          <div className="flex justify-between items-center w-16">
            <span>0</span>
            <span>5 km</span>
          </div>
          <div className="h-1 w-16 border-x border-b border-gray-400 relative">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1px] h-1 bg-gray-500" />
          </div>
        </div>

        {/* GIS Lat/Lon Grid Lines HUD */}
        <div className="absolute top-4 right-4 z-10 bg-slate-950/80 backdrop-blur-md px-2.5 py-1.5 rounded border border-slate-800 font-mono text-[9px] text-gray-500 pointer-events-none flex flex-col gap-0.5">
          <div>LAT: 19°07'N</div>
          <div>LON: 72°52'E</div>
        </div>

        {/* SVG Map Canvas */}
        <svg
          className="w-full h-full max-h-[100%] max-w-[100%] select-none transition-all duration-75 ease-out"
          viewBox={`${currentX} ${currentY} ${currentWidth} ${currentHeight}`}
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            {/* Mumbai Landmass Clip Paths */}
            <clipPath id="mumbaiClip">
              <path d={mumbaiPathD} />
            </clipPath>
            <clipPath id="thaneClip">
              <path d={thanePathD} />
            </clipPath>

            {/* Ocean Color Gradients */}
            <radialGradient id="marineShelf" cx="50%" cy="50%" r="70%">
              <stop offset="0%" stopColor="#141c2c" />
              <stop offset="40%" stopColor="#0b101b" />
              <stop offset="100%" stopColor="#03060c" />
            </radialGradient>
          </defs>

          {/* Interactive Group Map */}
          <g style={{ transformOrigin: 'center center' }}>
            {/* Deep Satellite Ocean Water Base */}
            <rect x="-100" y="-100" width="700" height="1000" fill="url(#marineShelf)" />

            {/* Ocean Text Annotations */}
            <text x="75" y="480" fill="#ffffff" fillOpacity="0.3" fontSize="8" fontWeight="bold" fontFamily="var(--font-mono)" letterSpacing="3.5" transform="rotate(-90 75 480)" className="uppercase pointer-events-none">
              {t.arabianSea || 'Arabian Sea'}
            </text>
            <text x="395" y="420" fill="#ffffff" fillOpacity="0.3" fontSize="8" fontWeight="bold" fontFamily="var(--font-mono)" letterSpacing="3.5" transform="rotate(90 395 420)" className="uppercase pointer-events-none">
              {t.thaneCreek || 'Thane Creek'}
            </text>

            {/* Coastline Glow */}
            <path
              d={mumbaiPathD}
              fill="none"
              stroke="#14b8a6"
              strokeWidth="1"
              strokeLinejoin="round"
              opacity="0.3"
              className="pointer-events-none"
            />
            <path
              d={thanePathD}
              fill="none"
              stroke="#14b8a6"
              strokeWidth="1"
              strokeLinejoin="round"
              opacity="0.25"
              className="pointer-events-none"
            />

            {/* Satellite Landmass Imagery */}
            <g clipPath="url(#mumbaiClip)">
              <image
                href={mumbaiSatelliteTexture}
                x="50"
                y="80"
                width="470"
                height="720"
                preserveAspectRatio="none"
                opacity="0.95"
              />
              <path
                d={mumbaiPathD}
                fill="rgba(0, 0, 0, 0.15)"
                className="pointer-events-none"
              />
            </g>

            <g clipPath="url(#thaneClip)">
              <image
                href={mumbaiSatelliteTexture}
                x="50"
                y="80"
                width="470"
                height="720"
                preserveAspectRatio="none"
                opacity="0.95"
              />
              <path
                d={thanePathD}
                fill="rgba(0, 0, 0, 0.25)"
                className="pointer-events-none"
              />
            </g>

            {/* Hybrid Labels */}
            <text
              x="200"
              y="540"
              fill="#ffffff"
              fillOpacity="0.25"
              fontSize="18"
              fontWeight="bold"
              fontFamily="var(--font-sans)"
              letterSpacing="8"
              textAnchor="middle"
              className="select-none pointer-events-none"
            >
              {t.mumbai || 'MUMBAI'}
            </text>

            {/* Road vectors overlay */}
            <g className="pointer-events-none opacity-70">
              <path
                d="M 140,105 L 150,150 L 140,250 L 150,320 L 170,400 L 140,520"
                fill="none"
                stroke="#eab308"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <path
                d="M 350,130 L 340,340 L 310,470 L 340,530 L 250,620"
                fill="none"
                stroke="#eab308"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </g>

            {/* Sea Link bridges */}
            <g className="pointer-events-none">
              <path d="M 140,520 Q 105,570 160,660" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" />
              <path d="M 140,520 Q 105,570 160,660" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeDasharray="2 2" strokeLinecap="round" />
            </g>

            {/* Draw standard map pins */}
            {filteredPins.map(pin => {
              const pinColor = getPinColorDetails(pin.riskLevel);
              const translatedName = MAP_PIN_TRANSLATIONS[lang]?.[pin.name] || pin.name;
              const labelWidth = translatedName.length * 8.2 + 22;
              const isSelected = selectedPin?.id === pin.id;
              
              return (
                <g
                  key={pin.id}
                  onClick={(e) => handlePinClick(pin, e)}
                  className="cursor-pointer group pointer-events-auto"
                >
                  <circle cx={pin.x} cy={pin.y} r="11" fill="none" stroke={pinColor.fill} strokeWidth="1.8" strokeOpacity="0.85" className="animate-pulse" />
                  <circle cx={pin.x} cy={pin.y} r="22" fill="none" stroke={pinColor.fill} strokeWidth="1.2" strokeOpacity="0.3" className="animate-pulse" />
                  <circle cx={pin.x} cy={pin.y} r="6.5" fill={pinColor.fill} stroke="#ffffff" strokeWidth="1.8" />

                  <g transform={`translate(${pin.x}, ${pin.y - 18})`}>
                    <rect
                      x={-labelWidth / 2}
                      y={-15}
                      width={labelWidth}
                      height={20}
                      rx="6"
                      fill="#0d0e12"
                      fillOpacity="0.95"
                      stroke={isSelected ? '#f97316' : '#ffffff'}
                      strokeWidth={isSelected ? '2.5' : '1.5'}
                      className="shadow-xl transition-all duration-200"
                    />
                    <text x="0" y="-1" textAnchor="middle" fill="#ffffff" fontSize="11.5" fontWeight="bold" fontFamily="var(--font-sans)" className="tracking-tight pointer-events-none select-none">
                      {translatedName}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* Dropped custom pin rendering (Neon Purple) removed */}
          </g>
        </svg>

        {/* Selected standard pin details popup */}
        {selectedPin && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-slate-950/95 border border-brand-orange/40 p-4 rounded-xl max-w-sm w-[92%] shadow-[0_4px_25px_rgba(0,0,0,0.6)] z-20 backdrop-blur-md animate-[fadeUp_0.2s_ease-out] no-drag space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-sm text-white">
                    {MAP_PIN_TRANSLATIONS[lang]?.[selectedPin.name] || selectedPin.name}
                  </span>
                  <span className="text-[10px] bg-slate-900 text-gray-400 px-1.5 py-0.5 rounded font-mono font-bold">
                    {t.ward} {selectedPin.wardCode}
                  </span>
                </div>
                <p className="text-[11px] text-gray-300 mt-1 leading-relaxed">{selectedPin.description}</p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); setSelectedPin(null); }}
                className="text-gray-500 hover:text-white text-sm px-1.5 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* NEAREST HELP STATIONS FOR THIS WARD */}
            {WARD_HELP_STATIONS[selectedPin.wardCode] && (
              <div className="bg-brand-navy/60 border border-slate-800/80 rounded-lg p-2.5 space-y-2 text-[10px] font-mono text-gray-400">
                <div className="text-white font-bold border-b border-slate-800 pb-1 flex items-center gap-1.5">
                  <PhoneCall className="w-3.5 h-3.5 text-brand-orange" />
                  <span>Nearest Ward Emergency Services</span>
                </div>
                <div className="space-y-1">
                  <p><strong className="text-gray-200">BMC Ward Office:</strong> {WARD_HELP_STATIONS[selectedPin.wardCode].office}</p>
                  <p><strong className="text-gray-200">Emergency Phone:</strong> <span className="text-brand-orange font-bold font-mono">{WARD_HELP_STATIONS[selectedPin.wardCode].phone}</span></p>
                  <p><strong className="text-gray-200">Relief Camp:</strong> {WARD_HELP_STATIONS[selectedPin.wardCode].shelter}</p>
                  <p><strong className="text-gray-200">Nearest Hospital:</strong> {WARD_HELP_STATIONS[selectedPin.wardCode].hospital}</p>
                </div>
              </div>
            )}

            <div className="mt-2 flex items-center justify-between border-t border-slate-800/80 pt-3">
              <div className="flex items-center gap-2">
                {renderDangerBadge(selectedPin.riskLevel, selectedPin.riskPercentage)}
                <span className="text-xs font-mono font-bold text-gray-400">
                  {selectedPin.riskPercentage}% Risk
                </span>
              </div>

              <button
                onClick={() => handleReportAction(selectedPin)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-orange hover:bg-brand-orange-hover text-white rounded text-xs font-bold font-display transition-all duration-200 cursor-pointer shadow-[0_0_12px_rgba(249,115,22,0.2)]"
              >
                <span>{t.reportIssueBtn}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Dropped custom pin details popup removed */}

      </div>

      {/* GPS LIVE DANGER DRAWER OVERLAY */}
      {showDangerDrawer && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-40 flex justify-end">
          <div className="w-full max-w-md bg-brand-navy-light border-l border-brand-navy-border h-full flex flex-col justify-between overflow-hidden animate-[fadeLeft_0.3s_ease-out] shadow-2xl p-5">
            
            <div className="flex-1 flex flex-col min-h-0">
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-brand-navy-border pb-4 mb-4">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-brand-orange animate-pulse" />
                  <h3 className="font-display font-bold text-sm text-white">Live Proximity Risk Analytics</h3>
                </div>
                <button
                  onClick={() => setShowDangerDrawer(false)}
                  className="p-1 rounded-lg hover:bg-slate-900 text-gray-500 hover:text-white transition-all cursor-pointer font-mono"
                >
                  ✕
                </button>
              </div>

              {/* GPS error banner */}
              {gpsError && (
                <div className="mb-4 p-3 bg-red-950/50 border border-red-500/30 text-red-400 text-xs rounded-lg font-mono flex items-start gap-2 select-text shadow-[0_0_12px_rgba(239,68,68,0.15)]">
                  <span>{gpsError}</span>
                </div>
              )}

              {/* Manual Area Picker Dropdown */}
              <div className="mb-4">
                <label className="block text-[11px] font-mono text-gray-400 mb-1">
                  📍 Or choose your area manually:
                </label>
                <select
                  value={manualAreaName || ""}
                  onChange={(e) => handleManualAreaSelect(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-brand-orange"
                >
                  <option value="">-- Select Mumbai Area --</option>
                  {MUMBAI_MANUAL_AREAS.map(area => (
                    <option key={area.name} value={area.name}>{area.name}</option>
                  ))}
                </select>
              </div>

              {/* Detected GPS Coordinates display */}
              {userLocation && (
                <div className="mb-3 px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-between text-[11px] font-mono text-gray-400">
                  <span className="text-gray-500">Live GPS Coordinates:</span>
                  <span className="text-emerald-400 font-bold">
                    {manualAreaName ? (
                      <span>📍 Manual: {manualAreaName}</span>
                    ) : (
                      <span>📍 {userLocation.lat.toFixed(5)}° N, {userLocation.lng.toFixed(5)}° E</span>
                    )}
                  </span>
                </div>
              )}

              {/* Nearest Location indicator */}
              <p className="text-[11px] text-gray-400 mb-3">
                Mumbai flood/pothole hotspots sorted by proximity to your live GPS coordinates:
              </p>

              {/* Sorted list of risks */}
              <div className="space-y-3 flex-1 overflow-y-auto custom-scrollbar pr-1">
                {nearbyDangers.map(({ id, name, wardCode, description, riskLevel, riskPercentage, distance, walkTime, driveTime, tag, originalPin }, idx) => (
                  <div
                    key={id}
                    onClick={() => {
                      setSelectedPin(originalPin);
                      setShowDangerDrawer(false);
                    }}
                    className="p-3 bg-brand-navy border border-slate-800 rounded-lg hover:border-slate-700 transition-all cursor-pointer flex justify-between gap-3"
                  >
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-white font-bold font-display text-xs">{idx + 1}. {MAP_PIN_TRANSLATIONS[lang]?.[name] || name}</span>
                        <span className="text-[9px] bg-slate-900 text-gray-400 font-mono font-bold px-1 py-0.5 rounded uppercase">
                          W {wardCode}
                        </span>
                        <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded uppercase ${
                          tag === '🧑 CITIZEN REPORTED' 
                            ? 'bg-purple-950/40 text-purple-400 border border-purple-800/30 shadow-[0_0_8px_rgba(168,85,247,0.15)]' 
                            : 'bg-blue-950/40 text-blue-400 border border-blue-800/20'
                        }`}>
                          {tag}
                        </span>
                      </div>
                      <p className="text-[10px] text-gray-400 line-clamp-1">{description}</p>
                      
                      {/* ETA metrics */}
                      <div className="flex items-center gap-2.5 text-[10px] font-mono text-gray-500 pt-1.5">
                        <span>🚶 Walk: ~{walkTime}m</span>
                        <span>🚗 Drive: ~{driveTime}m</span>
                      </div>
                    </div>

                    <div className="text-right shrink-0 flex flex-col justify-between items-end">
                      <span className="text-brand-orange font-bold font-mono text-xs">{distance.toFixed(1)} km</span>
                      {renderDangerBadge(riskLevel, riskPercentage)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="pt-4 border-t border-brand-navy-border flex justify-end">
              <button
                onClick={() => setShowDangerDrawer(false)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-xs font-mono text-gray-400 hover:text-white rounded-lg cursor-pointer"
              >
                Close Analytics
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
