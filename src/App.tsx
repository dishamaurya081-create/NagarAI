import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import WardMap from './components/WardMap';
import ReportForm from './components/ReportForm';
import BeforeAfter from './components/BeforeAfter';
import DashboardView from './components/DashboardView';
import AnnualReport from './components/AnnualReport';
import { Page, WardPin, RecentReport } from './types';
import { Key, ShieldCheck, ShieldAlert, CheckCircle, Info, CloudRain, Sun, Palette, Languages } from 'lucide-react';
import { TRANSLATIONS, Language } from './utils/translations';

export default function App() {
  const [activePage, setActivePage] = useState<Page>('map');
  const [apiKey, setApiKey] = useState<string>(() => import.meta.env.VITE_GEMINI_API_KEY || localStorage.getItem('gemini_key') || '');
  const [showApiKeyModal, setShowApiKeyModal] = useState<boolean>(false);
  const [tempApiKey, setTempApiKey] = useState<string>(() => import.meta.env.VITE_GEMINI_API_KEY || localStorage.getItem('gemini_key') || '');
  const [theme, setTheme] = useState<'monsoon' | 'koli' | 'marine'>('monsoon');
  const [lang, setLang] = useState<Language>('en');
  
  // Selected pin from map for autofill in form
  const [selectedPinForReport, setSelectedPinForReport] = useState<WardPin | null>(null);
 
  // Global feed of recent reports
  const [recentReports, setRecentReports] = useState<RecentReport[]>(() => {
    const DEFAULT_PRESET_REPORTS: RecentReport[] = [
      {
        id: 'r1',
        issueType: 'Waterlogging / Flooding',
        wardCode: 'KE',
        landmark: 'Andheri Subway Eastern Entrance',
        bmcDept: 'BMC Ward K/East Drainage Department',
        aiInsight: 'Milan Subway sits at a natural contours basin. Delayed micro-tunneling results in heavy rain backflows from nearby storm canals.',
        status: 'Critical',
        upvotes: 18,
        timestamp: '4 Hrs Ago'
      },
      {
        id: 'r2',
        issueType: 'Pothole Damage',
        wardCode: 'L',
        landmark: 'LBS Marg Kurla Junction',
        bmcDept: 'BMC Ward L Roads & Infrastructure Dept',
        aiInsight: 'High heavy vehicle transit over old sub-base gravel combined with water intrusion causes immediate asphalt binder shear failure.',
        status: 'Verified',
        upvotes: 12,
        timestamp: '6 Hrs Ago'
      },
      {
        id: 'r3',
        issueType: 'Broken Streetlights',
        wardCode: 'HW',
        landmark: 'Carter Road Promenade opposite CCD',
        bmcDept: 'BMC Ward H/West Electrical & Lighting',
        aiInsight: 'Coastal salt moisture creates corrosive scale on metal junctions. Street poles require high-salinity insulated joint boxes.',
        status: 'Pending',
        upvotes: 9,
        timestamp: '9 Hrs Ago'
      },
      {
        id: 'r4',
        issueType: 'Unmanaged Garbage',
        wardCode: 'PN',
        landmark: 'Malad Link Road near Infiniti Mall',
        bmcDept: 'BMC Ward P/North Solid Waste Dept',
        aiInsight: 'Illegal open commercial dumping washes into local stormwater culverts. Strict bin policing and daily truck clearing scheduled.',
        status: 'Resolved',
        upvotes: 24,
        timestamp: '12 Hrs Ago'
      },
      {
        id: 'r5',
        issueType: 'Blocked Stormwater Drain',
        wardCode: 'T',
        landmark: 'Mulund Station West side lanes',
        bmcDept: 'BMC Ward T Storm Water Drains (SWD) Dept',
        aiInsight: 'Litter accumulation combined with high silt deposition has compromised the localized water-retaining capacity of the brick drains.',
        status: 'Resolved',
        upvotes: 6,
        timestamp: '1 Day Ago'
      }
    ];

    try {
      const stored = localStorage.getItem('nagarai_user_reports');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return [...parsed, ...DEFAULT_PRESET_REPORTS];
        }
      }
    } catch (e) {
      console.warn("Failed to load user reports from localStorage:", e);
    }
    return DEFAULT_PRESET_REPORTS;
  });

  // Gamification Points State
  const [points, setPoints] = useState<number>(() => {
    try {
      const stored = localStorage.getItem('nagarai_points');
      return stored ? parseInt(stored, 10) : 120; // Default starting points
    } catch {
      return 120;
    }
  });

  const addPoints = (amount: number) => {
    setPoints(prev => {
      const updated = prev + amount;
      localStorage.setItem('nagarai_points', updated.toString());
      return updated;
    });
  };

  // Load API Key and Theme from localStorage on start
  useEffect(() => {
    const savedKey = import.meta.env.VITE_GEMINI_API_KEY || localStorage.getItem('gemini_key');
    if (savedKey) {
      setApiKey(savedKey);
      setTempApiKey(savedKey);
    }
    const savedTheme = localStorage.getItem('nagarai_theme') as 'monsoon' | 'koli' | 'marine';
    if (savedTheme) {
      setTheme(savedTheme);
    }
    const savedLang = localStorage.getItem('nagarai_lang') as Language;
    if (savedLang) {
      setLang(savedLang);
    }
  }, []);

  // Update root element CSS variables and classes dynamically when theme changes
  useEffect(() => {
    const root = document.documentElement;
    // Remove previous theme classes
    root.classList.remove('theme-monsoon', 'theme-koli', 'theme-marine');
    // Add current theme class
    root.classList.add(`theme-${theme}`);

    // Directly set the CSS variables on the root element to ensure live switching works flawlessly
    if (theme === 'monsoon') {
      root.style.setProperty('--theme-orange', '#f97316');
      root.style.setProperty('--theme-orange-hover', '#ea580c');
      root.style.setProperty('--theme-navy', '#05080f');
      root.style.setProperty('--theme-navy-light', '#0d1527');
      root.style.setProperty('--theme-navy-border', '#1e293b');
      root.style.setProperty('--theme-bg-secondary', '#0f172a');
      root.style.setProperty('--theme-text-primary', '#ffffff');
      root.style.setProperty('--theme-text-secondary', '#cbd5e1');
      root.style.setProperty('--theme-text-muted', '#64748b');
    } else if (theme === 'koli') {
      root.style.setProperty('--theme-orange', '#f25a22');
      root.style.setProperty('--theme-orange-hover', '#cb3d09');
      root.style.setProperty('--theme-navy', '#FAF6F0');
      root.style.setProperty('--theme-navy-light', '#F4EBE1');
      root.style.setProperty('--theme-navy-border', '#E4D8C8');
      root.style.setProperty('--theme-bg-secondary', '#EEDCBE');
      root.style.setProperty('--theme-text-primary', '#281D14');
      root.style.setProperty('--theme-text-secondary', '#584A3E');
      root.style.setProperty('--theme-text-muted', '#8E7E70');
    } else if (theme === 'marine') {
      root.style.setProperty('--theme-orange', '#06b6d4');
      root.style.setProperty('--theme-orange-hover', '#0891b2');
      root.style.setProperty('--theme-navy', '#0b071a');
      root.style.setProperty('--theme-navy-light', '#160e2e');
      root.style.setProperty('--theme-navy-border', '#3b0764');
      root.style.setProperty('--theme-bg-secondary', '#1a083a');
      root.style.setProperty('--theme-text-primary', '#ffffff');
      root.style.setProperty('--theme-text-secondary', '#fda4af');
      root.style.setProperty('--theme-text-muted', '#c084fc');
    }
  }, [theme]);

  const handleThemeChange = (newTheme: 'monsoon' | 'koli' | 'marine') => {
    setTheme(newTheme);
    localStorage.setItem('nagarai_theme', newTheme);
  };

  const handleLangChange = (newLang: Language) => {
    setLang(newLang);
    localStorage.setItem('nagarai_lang', newLang);
  };

  const handleSaveApiKey = () => {
    const trimmed = tempApiKey.trim();
    setApiKey(trimmed);
    localStorage.setItem('gemini_key', trimmed);
    setShowApiKeyModal(false);
  };

  const handleClearApiKey = () => {
    setApiKey('');
    setTempApiKey('');
    localStorage.removeItem('gemini_key');
    setShowApiKeyModal(false);
  };

  const handleSelectPinForReport = (pin: WardPin) => {
    setSelectedPinForReport(pin);
  };

  const handleUpvoteReport = (id: string) => {
    setRecentReports(prev => {
      const updated = prev.map(report => {
        if (report.id === id) {
          const newUpvotes = report.upvotes + 1;
          const isPending = report.status === 'Pending' || report.status === 'Critical';
          const newStatus = (newUpvotes >= 5 && isPending) ? 'Verified' : report.status;
          return { ...report, upvotes: newUpvotes, status: newStatus };
        }
        return report;
      });
      const userReportsOnly = updated.filter(r => r.id.startsWith('r-user-'));
      try {
        localStorage.setItem('nagarai_user_reports', JSON.stringify(userReportsOnly));
        localStorage.setItem('nagarai_reports', JSON.stringify(userReportsOnly));
      } catch (e) {
        console.warn("Failed to persist user reports", e);
      }
      return updated;
    });
    addPoints(15); // +15 XP for community verification verification vouch
  };

  const handleAddReportToFeed = (newReport: {
    issueType: string;
    wardCode: string;
    landmark: string;
    bmcDept: string;
    aiInsight: string;
    status: 'Critical' | 'Verified' | 'Pending' | 'Resolved';
    severity?: 'Critical' | 'High' | 'Medium' | 'Low';
    photoBase64?: string;
    afterPhotoBase64?: string;
    verificationNote?: string;
    lat?: number;
    lng?: number;
  }) => {
    const now = new Date();
    const formattedTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const fullReport: RecentReport = {
      id: `r-user-${Date.now()}`,
      issueType: newReport.issueType,
      wardCode: newReport.wardCode,
      landmark: newReport.landmark,
      bmcDept: newReport.bmcDept,
      aiInsight: newReport.aiInsight,
      status: newReport.status,
      upvotes: 1,
      timestamp: `${formattedTime} Today`,
      severity: newReport.severity,
      photoBase64: newReport.photoBase64,
      afterPhotoBase64: newReport.afterPhotoBase64,
      verificationNote: newReport.verificationNote,
      lat: newReport.lat,
      lng: newReport.lng
    };

    setRecentReports(prev => {
      const updated = [fullReport, ...prev];
      const userReportsOnly = updated.filter(r => r.id.startsWith('r-user-'));
      try {
        localStorage.setItem('nagarai_user_reports', JSON.stringify(userReportsOnly));
        localStorage.setItem('nagarai_reports', JSON.stringify(userReportsOnly));
      } catch (e) {
        console.warn("Failed to persist user report to localStorage:", e);
      }
      return updated;
    });
    addPoints(50); // +50 XP for reporting a civic issue
  };

  const t = TRANSLATIONS[lang];

  return (
    <div className={`flex h-screen w-screen overflow-hidden bg-brand-navy text-gray-100 theme-${theme}`}>
      
      {/* Sidebar navigation */}
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
        apiKey={apiKey}
        onSetApiKey={() => {
          setTempApiKey(apiKey);
          setShowApiKeyModal(true);
        }}
        t={t}
        lang={lang}
        userSubmittedCount={recentReports.filter(r => r.id.startsWith('r-user-')).length}
        points={points}
      />

      {/* Main Content Area */}
      <main className="flex-1 ml-[210px] p-6 h-screen overflow-y-auto relative flex flex-col custom-scrollbar">
        
        {/* Top Header Row */}
        <header className="flex items-center justify-between border-b border-brand-navy-border pb-4 mb-5 shrink-0">
          <div>
            <h1 className="text-xl font-display font-bold tracking-tight text-white flex items-center gap-2">
              {t.title}
              <span className="text-xs bg-slate-800 text-brand-orange px-2 py-0.5 rounded font-mono font-bold border border-slate-700 uppercase tracking-widest">
                CIVIC-GENAI v2.5
              </span>
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">{t.subtitle}</p>
          </div>

          <div className="flex items-center gap-3">
            {/* Language Selector Dropdown */}
            <div className="flex items-center gap-1.5 bg-slate-900 border border-brand-navy-border px-2.5 py-1.5 rounded-lg select-none">
              <Languages className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              <select
                value={lang}
                onChange={(e) => handleLangChange(e.target.value as Language)}
                className="bg-transparent text-xs font-mono font-semibold text-gray-300 hover:text-white transition-all cursor-pointer outline-none border-none py-0.5"
              >
                <option value="en" className="bg-slate-900 text-white text-xs">English</option>
                <option value="mr" className="bg-slate-900 text-white text-xs">मराठी</option>
                <option value="hi" className="bg-slate-900 text-white text-xs">हिन्दी</option>
              </select>
            </div>

            {/* Theme Selector */}
            <div className="flex items-center gap-1 bg-slate-900 border border-brand-navy-border p-1 rounded-lg">
              {[
                { id: 'monsoon', label: 'Monsoon', icon: CloudRain },
                { id: 'koli', label: 'Koli Dawn', icon: Sun },
                { id: 'marine', label: 'Marine Neon', icon: Palette }
              ].map(th => {
                const Icon = th.icon;
                const isSelected = theme === th.id;
                return (
                  <button
                    key={th.id}
                    onClick={() => handleThemeChange(th.id as any)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-all duration-200 cursor-pointer ${
                      isSelected
                        ? 'bg-brand-orange text-white shadow-sm font-bold'
                        : 'text-gray-400 hover:text-white hover:bg-slate-800/40'
                    }`}
                    title={th.label}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden md:inline">{th.label}</span>
                  </button>
                );
              })}
            </div>

            {/* API status chip in header */}
            <button
              onClick={() => {
                setTempApiKey(apiKey);
                setShowApiKeyModal(true);
              }}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-mono transition-all duration-200 cursor-pointer ${
                apiKey
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                  : 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20 animate-pulse'
              }`}
            >
              <Key className="w-3.5 h-3.5" />
              <span>{apiKey ? t.apiKeyConfigured : t.setApiKey}</span>
            </button>
          </div>
        </header>

        {/* Dynamic page container */}
        <div className="flex-1 min-h-0 relative">
          {activePage === 'map' && (
            <WardMap
              onSelectPinForReport={handleSelectPinForReport}
              setActivePage={setActivePage}
              t={t}
              lang={lang}
            />
          )}

          {activePage === 'report' && (
            <ReportForm
              apiKey={apiKey}
              selectedPin={selectedPinForReport}
              onClearSelectedPin={() => setSelectedPinForReport(null)}
              onAddReportToFeed={handleAddReportToFeed}
              t={t}
              lang={lang}
            />
          )}

          {activePage === 'before-after' && (
            <BeforeAfter
              apiKey={apiKey}
              t={t}
              lang={lang}
              recentReports={recentReports}
              setRecentReports={setRecentReports}
            />
          )}

          {activePage === 'dashboard' && (
            <DashboardView
              recentReports={recentReports}
              onUpvoteReport={handleUpvoteReport}
              t={t}
              lang={lang}
            />
          )}

          {activePage === 'annual-report' && (
            <AnnualReport
              apiKey={apiKey}
              t={t}
              lang={lang}
            />
          )}
        </div>
      </main>

      {/* GEMINI API KEY MODAL OVERLAY */}
      {showApiKeyModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 select-none animate-[fadeIn_0.2s_ease-out]">
          <div className="bg-brand-navy-light border border-brand-navy-border rounded-xl max-w-md w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center gap-3 border-b border-brand-navy-border pb-3">
              <div className="p-2 bg-brand-orange/15 rounded-lg text-brand-orange">
                <Key className="w-5 h-5 text-brand-orange" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base text-white">Configure Gemini AI Key</h3>
                <p className="text-[11px] text-gray-400">Direct integration to analyse photos & civil hydrology patterns</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-brand-navy border border-brand-navy-border p-3 rounded-lg text-xs text-gray-300 space-y-2 leading-relaxed">
                <span className="font-mono text-brand-orange font-bold uppercase tracking-wider block text-[10px]">How to retrieve a key:</span>
                <p>1. Go to <a href="https://aistudio.google.com" target="_blank" rel="noopener noreferrer" className="text-brand-orange underline">Google AI Studio</a></p>
                <p>2. Create a free API key & paste it here.</p>
                <p>3. This key is stored securely in your browser's <code className="text-gray-400 font-mono">localStorage</code>. No backend receives this key.</p>
              </div>

              <div>
                <label className="block text-[11px] font-mono text-gray-500 uppercase mb-1.5">Enter Gemini API Key</label>
                <input
                  type="password"
                  value={tempApiKey}
                  onChange={(e) => setTempApiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full bg-brand-navy border border-brand-navy-border hover:border-slate-700 focus:border-brand-orange focus:ring-1 focus:ring-brand-orange rounded-lg px-3 py-2 text-sm text-white transition-all outline-none font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-brand-navy-border pt-4">
              <button
                onClick={handleClearApiKey}
                className="px-3 py-2 bg-red-500/10 hover:bg-red-500/25 text-red-400 border border-red-500/15 rounded-lg text-xs font-bold transition-all cursor-pointer font-mono"
              >
                CLEAR KEY
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowApiKeyModal(false)}
                  className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer font-display"
                >
                  CANCEL
                </button>
                <button
                  onClick={handleSaveApiKey}
                  className="px-4 py-2 bg-brand-orange hover:bg-brand-orange-hover text-white rounded-lg text-xs font-bold transition-all cursor-pointer font-display shadow-lg"
                >
                  SAVE KEY
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
