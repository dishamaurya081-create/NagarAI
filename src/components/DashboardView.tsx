import React, { useEffect, useRef, useState } from 'react';
import { BarChart3, Users, Clock, AlertTriangle, CheckCircle, ThumbsUp, Radio, HelpCircle, Volume2, VolumeX, Flame, Check, Download } from 'lucide-react';
import { RecentReport } from '../types';
import { translateText, Language } from '../utils/translations';

interface DashboardViewProps {
  recentReports: RecentReport[];
  onUpvoteReport: (id: string) => void;
  t: any;
  lang: Language;
}

export default function DashboardView({ recentReports, onUpvoteReport, t, lang }: DashboardViewProps) {
  const [speakingReportId, setSpeakingReportId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [severityFilter, setSeverityFilter] = useState<'All' | 'Critical' | 'High' | 'Medium' | 'Low'>('All');

  const [votedReports, setVotedReports] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('nagarai_voted_reports');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [upvotedReports, setUpvotedReports] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('nagarai_upvoted_reports');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const handleVoteOrVerify = (reportId: string, isUpvote: boolean) => {
    if (votedReports.includes(reportId) || upvotedReports.includes(reportId)) {
      return;
    }

    if (isUpvote) {
      const nextUpvoted = [...upvotedReports, reportId];
      setUpvotedReports(nextUpvoted);
      try {
        localStorage.setItem('nagarai_upvoted_reports', JSON.stringify(nextUpvoted));
      } catch (e) {
        console.warn("localStorage error:", e);
      }
    } else {
      const nextVoted = [...votedReports, reportId];
      setVotedReports(nextVoted);
      try {
        localStorage.setItem('nagarai_voted_reports', JSON.stringify(nextVoted));
      } catch (e) {
        console.warn("localStorage error:", e);
      }
    }

    onUpvoteReport(reportId);
  };

  const handleDownloadReport = () => {
    const headers = ['ID', 'Issue Type', 'Ward', 'Landmark', 'BMC Department', 'AI Insight', 'Status', 'Verifications', 'Timestamp'];
    const rows = recentReports.map(r => [
      r.id,
      r.issueType,
      r.wardCode,
      r.landmark,
      r.bmcDept,
      r.aiInsight,
      r.status,
      r.upvotes,
      r.timestamp
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(","))].join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `NagarAI_Civic_Intelligence_Report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredReports = recentReports.filter(report => {
    // 1. Severity filter
    if (severityFilter !== 'All') {
      const severity = report.severity || (
        report.status === 'Critical' ? 'Critical' :
        report.status === 'Verified' ? 'High' :
        report.status === 'Pending' ? 'Medium' : 'Low'
      );
      if (severity !== severityFilter) return false;
    }

    // 2. Keyword search query
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const matchIssue = report.issueType?.toLowerCase().includes(q) || translateText(report.issueType, lang).toLowerCase().includes(q);
      const matchLandmark = report.landmark?.toLowerCase().includes(q) || translateText(report.landmark, lang).toLowerCase().includes(q);
      const matchBmcDept = report.bmcDept?.toLowerCase().includes(q) || translateText(report.bmcDept, lang).toLowerCase().includes(q);
      const matchInsight = report.aiInsight?.toLowerCase().includes(q) || translateText(report.aiInsight, lang).toLowerCase().includes(q);
      return matchIssue || matchLandmark || matchBmcDept || matchInsight;
    }

    return true;
  });

  // Stop any active speech on component unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSpeak = (report: RecentReport) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      alert("Text-to-Speech is not supported in this browser.");
      return;
    }

    if (speakingReportId === report.id) {
      window.speechSynthesis.cancel();
      setSpeakingReportId(null);
    } else {
      window.speechSynthesis.cancel();
      
      const translatedIssueType = translateText(report.issueType, lang);
      const translatedLandmark = translateText(report.landmark, lang);
      const translatedStatus = translateText(report.status, lang);
      const translatedAiInsight = translateText(report.aiInsight, lang);
      const translatedBmcDept = translateText(report.bmcDept, lang);

      let textToSpeak = "";
      if (lang === 'mr') {
        textToSpeak = `${translatedLandmark || 'विशिष्ट ठिकाण'} येथे ${translatedIssueType} नोंदवले गेले आहे. प्रभाग ${report.wardCode}. सद्य स्थिती ${translatedStatus} आहे. AI विश्लेषणानुसार: ${translatedAiInsight}. जबाबदारी ${translatedBmcDept} कडे सोपवण्यात आली आहे.`;
      } else if (lang === 'hi') {
        textToSpeak = `${translatedLandmark || 'निर्दिष्ट स्थान'} पर ${translatedIssueType} दर्ज किया गया है। वार्ड ${report.wardCode}। वर्तमान स्थिति ${translatedStatus} है। AI विश्लेषण के अनुसार: ${translatedAiInsight}। जिम्मेदारी ${translatedBmcDept} को सौंपी गई है।`;
      } else {
        textToSpeak = `${report.issueType} reported at ${report.landmark || 'specified landmark'}. Ward ${report.wardCode}. Current status is ${report.status}. AI analysis states: ${report.aiInsight}. Responsibility dispatched to ${report.bmcDept}.`;
      }
      
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      if (lang === 'mr') {
        utterance.lang = 'mr-IN';
      } else if (lang === 'hi') {
        utterance.lang = 'hi-IN';
      } else {
        utterance.lang = 'en-IN';
      }

      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(v => {
        if (lang === 'mr') return v.lang.includes('mr-IN');
        if (lang === 'hi') return v.lang.includes('hi-IN');
        return v.lang.includes('en-IN') || v.lang.includes('en-GB') || v.lang.includes('en-US');
      }) || voices.find(v => v.lang.includes('hi-IN')) || voices.find(v => v.lang.includes('en-IN'));

      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }
      
      utterance.onend = () => {
        setSpeakingReportId(null);
      };
      utterance.onerror = () => {
        setSpeakingReportId(null);
      };
      
      window.speechSynthesis.speak(utterance);
      setSpeakingReportId(report.id);
    }
  };

  // Canvas refs for Chart.js
  const lineCanvasRef = useRef<HTMLCanvasElement>(null);
  const barCanvasRef = useRef<HTMLCanvasElement>(null);
  const lineChartInstanceRef = useRef<any>(null);
  const barChartInstanceRef = useRef<any>(null);

  // Initialize charts dynamically using the globally loaded Chart.js script
  useEffect(() => {
    if (typeof window !== 'undefined' && (window as any).Chart) {
      const ChartClass = (window as any).Chart;

      // Clean up previous instances
      if (lineChartInstanceRef.current) lineChartInstanceRef.current.destroy();
      if (barChartInstanceRef.current) barChartInstanceRef.current.destroy();

      const monDays = lang === 'mr' 
        ? ['सोम', 'मंगळ', 'बुध', 'गुरू', 'शुक्र', 'शनी', 'रवि']
        : lang === 'hi'
        ? ['सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि', 'रवि']
        : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

      // Instantiating Line Chart (7-day trend)
      if (lineCanvasRef.current) {
        lineChartInstanceRef.current = new ChartClass(lineCanvasRef.current, {
          type: 'line',
          data: {
            labels: monDays,
            datasets: [
              {
                label: translateText('Waterlogging', lang),
                data: [18, 35, 48, 22, 12, 64, 45],
                borderColor: '#f97316', // brand orange
                backgroundColor: 'rgba(249, 115, 22, 0.08)',
                borderWidth: 2,
                tension: 0.35,
                fill: true,
                pointBackgroundColor: '#f97316'
              },
              {
                label: translateText('Potholes', lang),
                data: [42, 58, 52, 79, 84, 62, 71],
                borderColor: '#eab308', // yellow
                backgroundColor: 'rgba(234, 179, 8, 0.02)',
                borderWidth: 2,
                tension: 0.35,
                pointBackgroundColor: '#eab308'
              },
              {
                label: translateText('Garbage', lang),
                data: [15, 24, 21, 38, 29, 31, 35],
                borderColor: '#06b6d4', // cyan
                backgroundColor: 'rgba(6, 182, 212, 0.02)',
                borderWidth: 2,
                tension: 0.35,
                pointBackgroundColor: '#06b6d4'
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: 'top',
                labels: {
                  color: '#94a3b8',
                  font: { family: 'Space Grotesk', size: 10 },
                  padding: 10
                }
              }
            },
            scales: {
              x: {
                grid: { color: 'rgba(30, 41, 59, 0.3)' },
                ticks: { color: '#94a3b8', font: { family: 'Space Grotesk', size: 10 } }
              },
              y: {
                grid: { color: 'rgba(30, 41, 59, 0.3)' },
                ticks: { color: '#94a3b8', font: { family: 'Inter', size: 10 } }
              }
            }
          }
        });
      }

      // Instantiating Bar Chart (Issues by Type)
      if (barCanvasRef.current) {
        barChartInstanceRef.current = new ChartClass(barCanvasRef.current, {
          type: 'bar',
          data: {
            labels: ['Waterlogging', 'Potholes', 'Streetlights', 'Garbage', 'Pipelines', 'Fallen Trees', 'Blocked Drains'].map(lbl => translateText(lbl, lang)),
            datasets: [
              {
                label: translateText('Report Volume', lang),
                data: [85, 112, 45, 62, 31, 18, 59],
                backgroundColor: [
                  'rgba(249, 115, 22, 0.8)', // orange
                  'rgba(234, 179, 8, 0.8)', // yellow
                  'rgba(16, 185, 129, 0.8)', // emerald
                  'rgba(6, 182, 212, 0.8)', // cyan
                  'rgba(59, 130, 246, 0.8)', // blue
                  'rgba(139, 92, 246, 0.8)', // violet
                  'rgba(239, 68, 68, 0.8)'  // red
                ],
                borderRadius: 5,
                borderWidth: 0
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            onClick: (event: any, activeElements: any) => {
              if (activeElements && activeElements.length > 0) {
                const index = activeElements[0].index;
                const labels = ['Waterlogging', 'Potholes', 'Streetlights', 'Garbage', 'Pipelines', 'Fallen Trees', 'Blocked Drains'];
                const clickedLabel = labels[index];
                setSearchQuery(clickedLabel);
              }
            },
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  footer: () => '💡 Click bar to filter list'
                }
              }
            },
            scales: {
              x: {
                grid: { display: false },
                ticks: { color: '#94a3b8', font: { family: 'Space Grotesk', size: 9 } }
              },
              y: {
                grid: { color: 'rgba(30, 41, 59, 0.3)' },
                ticks: { color: '#94a3b8', font: { family: 'Inter', size: 10 } }
              }
            }
          }
        });
      }
    }

    return () => {
      if (lineChartInstanceRef.current) lineChartInstanceRef.current.destroy();
      if (barChartInstanceRef.current) barChartInstanceRef.current.destroy();
    };
  }, [lang]);

  return (
    <div className="w-full h-full overflow-y-auto custom-scrollbar pr-1 pb-10 space-y-6 select-none animate-[fadeUp_0.4s_ease-out]">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-brand-navy-border pb-4">
        <div>
          <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-brand-orange" />
            {t.dbTitle}
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">{t.dbSubtitle}</p>
        </div>

        <button
          onClick={handleDownloadReport}
          className="flex items-center gap-2 px-3.5 py-2 bg-brand-orange hover:bg-brand-orange-hover text-white rounded-lg text-xs font-bold font-display tracking-wide shadow-lg transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>{lang === 'mr' ? 'अहवाल डाउनलोड करा (CSV)' : lang === 'hi' ? 'रिपोर्ट डाउनलोड करें (CSV)' : 'Download Report (CSV)'}</span>
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: t.totalReports, value: '312', change: translateText('+28 today', lang), icon: AlertTriangle, iconColor: 'text-brand-orange', bg: 'bg-orange-500/5' },
          { label: t.fullyResolved, value: '246', change: translateText('79% rate', lang), icon: CheckCircle, iconColor: 'text-emerald-400', bg: 'bg-emerald-500/5' },
          { label: t.inProgress, value: '44', change: translateText('SLA active', lang), icon: Clock, iconColor: 'text-amber-400', bg: 'bg-amber-500/5' },
          { label: t.criticalRisks, value: '22', change: translateText('Red-alerted', lang), icon: AlertTriangle, iconColor: 'text-red-500', bg: 'bg-red-500/5' },
          { label: t.activeCitizens, value: '6.1K', change: translateText('Engaged users', lang), icon: Users, iconColor: 'text-blue-400', bg: 'bg-blue-500/5' },
          { label: t.resolutionSpeed, value: '79%', change: translateText('Avg 5.8 hrs', lang), icon: CheckCircle, iconColor: 'text-cyan-400', bg: 'bg-cyan-500/5' },
        ].map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className={`p-4 rounded-xl border border-brand-navy-border ${stat.bg} flex flex-col justify-between h-[105px]`}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-mono font-bold text-gray-500 tracking-wider">{stat.label}</span>
                <Icon className={`w-4 h-4 ${stat.iconColor}`} />
              </div>
              <div className="mt-2">
                <span className="font-display font-bold text-xl text-white">{stat.value}</span>
                <span className="text-[9px] font-mono text-gray-500 block mt-0.5">{stat.change}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        
        {/* 7-Day Monsoon Trend */}
        <div className="bg-brand-navy-light border border-brand-navy-border p-4 rounded-xl flex flex-col h-[300px]">
          <h3 className="text-xs font-mono uppercase font-bold text-gray-400 mb-3 border-b border-brand-navy-border pb-2 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-brand-orange rounded-full" />
            {translateText('7-Day Monsoon Incident Trend', lang)}
          </h3>
          <div className="flex-1 relative">
            <canvas ref={lineCanvasRef} />
          </div>
        </div>

        {/* Incidents by Department */}
        <div className="bg-brand-navy-light border border-brand-navy-border p-4 rounded-xl flex flex-col h-[300px]">
          <h3 className="text-xs font-mono uppercase font-bold text-gray-400 mb-3 border-b border-brand-navy-border pb-2 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
            {translateText('Incident Distribution by Civic Parameter', lang)}
          </h3>
          <div className="flex-1 relative">
            <canvas ref={barCanvasRef} />
          </div>
        </div>
      </div>

      {/* Live Incidents Feed */}
      <div className="bg-brand-navy-light border border-brand-navy-border p-5 rounded-xl">
        <div className="flex items-center justify-between border-b border-brand-navy-border pb-3 mb-4">
          <h3 className="font-display font-bold text-sm text-white flex items-center gap-2">
            <Radio className="w-4 h-4 text-brand-orange animate-pulse" />
            {t.liveTelemetry}
          </h3>
          <span className="text-[10px] text-gray-500 font-mono">{t.liveSubtitle}</span>
        </div>

        {/* Search and Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
          <div className="col-span-1 sm:col-span-2 relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by keyword (e.g. Kurla, water, road)..."
              className="w-full bg-brand-navy border border-brand-navy-border hover:border-slate-800 focus:border-brand-orange/50 rounded-lg px-3.5 py-2 text-xs text-gray-200 outline-none transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-gray-500 hover:text-white text-xs cursor-pointer"
                title="Clear"
              >
                ✕
              </button>
            )}
          </div>
          <div className="relative">
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as any)}
              className="w-full bg-brand-navy border border-brand-navy-border hover:border-slate-800 focus:border-brand-orange/50 rounded-lg px-3.5 py-2 text-xs text-gray-300 font-mono outline-none transition-colors cursor-pointer"
            >
              <option value="All" className="bg-slate-900 text-xs">All Severities</option>
              <option value="Critical" className="bg-slate-900 text-xs">Critical</option>
              <option value="High" className="bg-slate-900 text-xs">High</option>
              <option value="Medium" className="bg-slate-900 text-xs">Medium</option>
              <option value="Low" className="bg-slate-900 text-xs">Low</option>
            </select>
          </div>
        </div>

        {/* Incident rows */}
        <div className="space-y-3">
          {filteredReports.length === 0 ? (
            <div className="py-12 text-center text-xs text-gray-500 font-mono border border-dashed border-slate-800 rounded-xl">
              No incidents match the search filter.
            </div>
          ) : (
            filteredReports.map(report => {
              const isCritical = report.status === 'Critical';
              const isVerified = report.status === 'Verified';
              const isResolved = report.status === 'Resolved';
              const isPending = report.status === 'Pending';

              return (
                <div
                  key={report.id}
                  className="bg-brand-navy/60 hover:bg-brand-navy/90 border border-brand-navy-border rounded-xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-all duration-200"
                >
                  {/* Left Side: Detail & Ward info */}
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Status badge */}
                      <span className={`text-[9px] uppercase font-bold font-mono px-2 py-0.5 rounded ${
                        isCritical
                          ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                          : isVerified
                          ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                          : isResolved
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}>
                        {translateText(report.status, lang).toUpperCase()}
                      </span>

                      {/* Trending Badge */}
                      {report.upvotes >= 5 && (
                        <span className="text-[9px] font-bold font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/25 flex items-center gap-0.5 animate-pulse shadow-[0_0_8px_rgba(245,158,11,0.25)]">
                          <Flame className="w-3 h-3 text-amber-500 fill-current animate-bounce" />
                          TRENDING
                        </span>
                      )}

                      {/* Ward code */}
                      <span className="text-[10px] bg-slate-900 border border-slate-800 text-gray-400 px-1.5 py-0.5 rounded font-mono font-bold uppercase">
                        {t.ward} {report.wardCode}
                      </span>

                      {/* Issue Type */}
                      <span className="text-[11px] text-white font-display font-bold">
                        {translateText(report.issueType, lang)}
                      </span>

                      <span className="text-gray-500 text-xs font-medium">•</span>

                      {/* Landmark */}
                      <span className="text-xs text-gray-400">
                        {translateText(report.landmark, lang)}
                      </span>
                    </div>

                    {/* AI Insight snippet */}
                    <p className="text-xs text-gray-300 italic leading-relaxed pl-3 border-l-2 border-brand-orange/40">
                      "{translateText(report.aiInsight, lang)}"
                    </p>

                    {/* Assigned Department */}
                    <div className="text-[10px] font-mono text-gray-500 flex items-center gap-1">
                      <span>{lang === 'mr' ? 'नियुक्त विभाग:' : lang === 'hi' ? 'नियुक्त विभाग:' : 'Dispatched To:'}</span>
                      <span className="text-brand-orange font-bold font-mono">{translateText(report.bmcDept, lang)}</span>
                      <span>•</span>
                      <span>{translateText(report.timestamp, lang)}</span>
                    </div>
                  </div>

                  {/* Right Side: Upvote & Speak Buttons */}
                  <div className="flex items-center gap-2 shrink-0 self-end md:self-auto border-t md:border-t-0 border-brand-navy-border w-full md:w-auto pt-2.5 md:pt-0 justify-end">
                    <button
                      type="button"
                      onClick={() => handleSpeak(report)}
                      className={`flex items-center justify-center p-1.5 rounded-lg border transition-all duration-200 cursor-pointer ${
                        speakingReportId === report.id
                          ? 'bg-brand-orange/20 border-brand-orange text-brand-orange animate-pulse shadow-[0_0_12px_rgba(249,115,22,0.25)]'
                          : 'bg-slate-900 border-slate-800 text-gray-400 hover:text-white hover:bg-slate-800/80 hover:border-slate-700'
                      }`}
                      title={speakingReportId === report.id ? "Stop reading" : "Read aloud (Listen)"}
                    >
                      {speakingReportId === report.id ? (
                        <VolumeX className="w-3.5 h-3.5" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      onClick={() => handleVoteOrVerify(report.id, report.upvotes >= 5)}
                      disabled={votedReports.includes(report.id) || upvotedReports.includes(report.id)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono transition-all duration-200 border ${
                        votedReports.includes(report.id) || upvotedReports.includes(report.id)
                          ? 'bg-slate-950 border-slate-900 text-gray-500 cursor-not-allowed opacity-60'
                          : report.upvotes >= 5
                          ? 'bg-amber-500/10 border-amber-500/35 text-amber-400 font-bold shadow-[0_0_10px_rgba(245,158,11,0.1)] cursor-pointer'
                          : 'bg-slate-900 border-slate-800 text-gray-400 hover:text-blue-400 hover:border-blue-500/30 cursor-pointer'
                      }`}
                    >
                      {votedReports.includes(report.id) || upvotedReports.includes(report.id) ? (
                        <>
                          <span>✅ Already Verified</span>
                        </>
                      ) : report.upvotes >= 5 ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                          <span>{report.upvotes} {lang === 'mr' ? 'नागरिक पडताळणी' : lang === 'hi' ? 'नागरिक सत्यापित' : 'CITIZEN VERIFIED'}</span>
                        </>
                      ) : (
                        <>
                          <ThumbsUp className="w-3.5 h-3.5 text-gray-500 group-hover:text-blue-400 group-hover:scale-110 transition-all" />
                          <span>{report.upvotes} {lang === 'mr' ? 'पडताळणी करा (+१५ XP)' : lang === 'hi' ? 'सत्यापित करें (+१५ XP)' : 'Verify (+15 XP)'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
