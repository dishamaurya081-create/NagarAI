import React from 'react';
import { Map, AlertTriangle, CheckSquare, BarChart3, Key, Plus, ShieldAlert, Calendar, Trophy, Medal } from 'lucide-react';
import { Page } from '../types';

interface SidebarProps {
  activePage: Page;
  setActivePage: (page: Page) => void;
  apiKey: string;
  onSetApiKey: () => void;
  t: any;
  lang: string;
  userSubmittedCount: number;
  points: number;
}

export default function Sidebar({ activePage, setActivePage, apiKey, onSetApiKey, t, lang, userSubmittedCount, points }: SidebarProps) {
  const menuItems = [
    { id: 'map', label: t.wardPulseMap, icon: Map },
    { id: 'report', label: t.reportIssue, icon: AlertTriangle },
    { id: 'before-after', label: t.beforeAfter, icon: CheckSquare },
    { id: 'dashboard', label: t.dashboard, icon: BarChart3 },
    { id: 'annual-report', label: lang === 'mr' ? '📅 वार्षिक अहवाल' : lang === 'hi' ? '📅 वार्षिक रिपोर्ट' : '📅 Annual Report', icon: Calendar },
  ] as const;

  // Determine gamification badge based on points
  let badgeName = 'Civic Rookie 🎖️';
  let badgeStyle = 'bg-blue-500/10 text-blue-400 border-blue-500/20';
  if (points >= 500) {
    badgeName = 'Mumbai Hero 🏆';
    badgeStyle = 'bg-brand-orange/15 text-brand-orange border-brand-orange/30 shadow-[0_0_10px_rgba(249,115,22,0.15)]';
  } else if (points >= 200) {
    badgeName = 'Ward Guardian 🛡️';
    badgeStyle = 'bg-purple-500/10 text-purple-400 border-purple-500/20';
  }

  return (
    <aside className="w-[210px] bg-brand-navy-light border-r border-brand-navy-border flex flex-col h-screen fixed top-0 left-0 z-30 select-none">
      {/* Brand Header */}
      <div className="p-4 border-b border-brand-navy-border flex flex-col justify-center">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-orange-500/10 border border-orange-500/30 rounded-lg shadow-[0_0_12px_rgba(249,115,22,0.15)]">
            <ShieldAlert className="w-5 h-5 text-brand-orange animate-pulse" />
          </div>
          <span className="font-display font-bold text-lg tracking-tight bg-gradient-to-r from-white via-gray-200 to-brand-orange bg-clip-text text-transparent">
            Nagar<span className="text-brand-orange">AI</span>
          </span>
        </div>
        <span className="text-[9px] text-gray-500 font-mono tracking-wider mt-1 uppercase">
          {lang === 'en' ? 'Mumbai Civic Intel' : lang === 'mr' ? 'मुंबई नागरी माहिती' : 'मुंबई नागरिक खुफिया'}
        </span>
      </div>

      {/* Gamification Points & Badge Widget */}
      <div className="px-3 pt-3">
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3 space-y-1.5 shadow-[inset_0_1px_3px_rgba(255,255,255,0.05)]">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-gray-500 uppercase">CIVIC REWARDS</span>
            <div className="flex items-center gap-1 text-[11px] font-bold text-brand-orange font-mono">
              <Trophy className="w-3.5 h-3.5" />
              <span>{points} XP</span>
            </div>
          </div>
          <div className={`text-[10px] font-bold px-2 py-1 rounded border text-center ${badgeStyle}`}>
            {badgeName}
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-3 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200 group text-left ${
                isActive
                  ? 'bg-brand-orange/10 text-brand-orange border-l-2 border-brand-orange font-medium shadow-[inset_0_0_8px_rgba(249,115,22,0.05)]'
                  : 'text-gray-400 hover:text-white hover:bg-slate-800/40 border-l-2 border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 transition-transform duration-200 group-hover:scale-110 ${isActive ? 'text-brand-orange' : 'text-gray-400 group-hover:text-white'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}

        {/* CTA Button */}
        <div className="pt-4 px-1">
          <button
            onClick={() => setActivePage('report')}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-brand-orange hover:bg-brand-orange-hover text-white rounded-lg text-xs font-semibold font-display shadow-[0_0_15px_rgba(249,115,22,0.2)] hover:shadow-[0_0_20px_rgba(249,115,22,0.35)] transition-all duration-300"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.reportNow}</span>
          </button>
        </div>
      </nav>

      {/* Mini Stats & Key Config */}
      <div className="p-4 border-t border-brand-navy-border space-y-4">
        <div className="bg-brand-navy p-3 rounded-lg border border-brand-navy-border space-y-2">
          <div className="flex items-center justify-between text-[10px] font-mono">
            <span className="text-gray-500 uppercase">{t.monsoonRisk}</span>
            <span className="text-red-500 font-semibold uppercase flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping"></span>
              {t.severe}
            </span>
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono">
            <span className="text-gray-500 uppercase">{t.bmcResponse}</span>
            <span className="text-emerald-400 font-semibold">79% Speed</span>
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono">
            <span className="text-gray-500 uppercase">{t.tideWarning}</span>
            <span className="text-amber-400 font-semibold">4.8m High</span>
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono border-t border-slate-800/80 pt-1.5 mt-1.5">
            <span className="text-gray-400 uppercase">SUBMITTED TODAY</span>
            <span className="text-brand-orange font-bold font-mono animate-pulse">{userSubmittedCount} REPORTS</span>
          </div>
        </div>

        {/* API Key configuration */}
        <button
          onClick={onSetApiKey}
          className="w-full flex items-center justify-between p-2.5 bg-slate-900/60 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-lg text-xs font-mono transition-all duration-200 text-left group"
        >
          <div className="flex items-center gap-2">
            <Key className={`w-3.5 h-3.5 ${apiKey ? 'text-emerald-400' : 'text-gray-500 group-hover:text-amber-400'}`} />
            <span className="text-gray-400">{t.geminiKey}</span>
          </div>
          <span className={`px-1.5 py-0.5 rounded text-[9px] uppercase font-bold tracking-wider ${apiKey ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400 animate-pulse'}`}>
            {apiKey ? t.active : t.unset}
          </span>
        </button>
      </div>
    </aside>
  );
}
