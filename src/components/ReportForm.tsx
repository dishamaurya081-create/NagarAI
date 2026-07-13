import React, { useState, useRef } from 'react';
import { AlertTriangle, Upload, Loader2, CheckCircle, HelpCircle, ShieldAlert, FileText, Phone, Clock, Lightbulb, Play, Mic, MicOff, X } from 'lucide-react';
import { IssueReport, GeminiResponse, MUMBAI_WARDS, WardPin, MAP_PINS } from '../types';
import { generateIssueFallback } from '../utils/fallbackData';
import { Language } from '../utils/translations';
import { GoogleGenAI } from '@google/genai';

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

async function callGemini(prompt: any) {
  console.log("[Gemini API Request] callGemini prompt input:", JSON.stringify(prompt, null, 2));
  try {
    const aiClient = getAiClient();
    if (!aiClient) {
      console.warn("No Gemini API client available. Using fallback.");
      return null;
    }
    const response = await aiClient.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt
    });
    console.log("[Gemini API Response] callGemini response output:", response?.text);
    return response.text;
  } catch (e) {
    console.error("[Gemini API Error] callGemini failed:", e);
    return null;
  }
}

function generateDefaultEscalationLetter(issueType: string, ward: string, landmark: string, severity: string, reporterName: string) {
  const dateStr = new Date().toLocaleDateString();
  const timeStr = new Date().toLocaleTimeString();
  const name = reporterName || 'Concerned Citizen';
  return `To,
The Ward Officer,
${ward || 'Local Ward'} Municipal Office,
Municipal Corporation of Greater Mumbai (MCGM),
Mumbai.

Subject: Urgent Escalation of Public Grievance regarding ${issueType || 'Civic Issue'} at ${landmark || 'Specified Location'}

Respected Sir/Madam,

This is to formally escalate a critical civic issue reported by citizen ${name}. 

Grievance Details:
- Issue Type: ${issueType || 'Civic Issue'}
- Location: ${landmark || 'Specified Location'}, Ward: ${ward || 'Local Ward'}
- Severity Level: ${severity || 'Medium'}
- Date of Reporting: ${dateStr} at ${timeStr}

The aforementioned issue represents an active risk to public safety and infrastructure in the locality, requiring immediate remediation. We request your department to dispatch a ground inspection crew and initiate repairs without further delay.

Immediate action required within 48 hours as per BMC SLA guidelines.

Sincerely,
${name}
NagarAI Citizen Redressal Portal`;
}

interface ReportFormProps {
  apiKey: string;
  selectedPin: WardPin | null;
  onClearSelectedPin: () => void;
  onAddReportToFeed: (report: RecentReportForFeed) => void;
  t: any;
  lang: Language;
}

interface RecentReportForFeed {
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
}

export default function ReportForm({ apiKey, selectedPin, onClearSelectedPin, onAddReportToFeed, t, lang }: ReportFormProps) {
  // Form values
  const [issueType, setIssueType] = useState<string>('');
  const [ward, setWard] = useState<string>('');
  const [landmark, setLandmark] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [severity, setSeverity] = useState<'Critical' | 'Medium' | 'Low'>('Medium');
  const [reporterName, setReporterName] = useState<string>('');
  
  // Custom Latitude and Longitude state
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);

  // Find a latitude/longitude for a given ward code
  const getWardLatLngFallback = (wardCode: string) => {
    const matchingPin = MAP_PINS.find(p => p.wardCode === wardCode);
    if (matchingPin) {
      const targetLat = 19.26 - ((matchingPin.y - 80) / 720) * (19.26 - 18.89);
      const targetLng = 72.75 + ((matchingPin.x - 50) / 470) * (72.94 - 72.75);
      return { lat: targetLat, lng: targetLng };
    }
    const fallbackCoords: Record<string, { lat: number; lng: number }> = {
      'A': { lat: 18.926, lng: 72.833 },
      'B': { lat: 18.951, lng: 72.838 },
      'C': { lat: 18.945, lng: 72.825 },
      'D': { lat: 18.960, lng: 72.810 },
      'E': { lat: 18.975, lng: 72.835 },
      'FS': { lat: 19.001, lng: 72.842 },
      'ME': { lat: 19.062, lng: 72.927 },
      'N': { lat: 19.085, lng: 72.908 },
      'RN': { lat: 19.250, lng: 72.859 },
      'RS': { lat: 19.205, lng: 72.844 }
    };
    return fallbackCoords[wardCode] || { lat: 19.0544, lng: 72.8402 };
  };
  
  // Speech recognition state
  const [listeningField, setListeningField] = useState<'landmark' | 'description' | 'reporterName' | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  // Clean up speech recognition on unmount
  React.useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onstart = null;
          recognitionRef.current.onresult = null;
          recognitionRef.current.onerror = null;
          recognitionRef.current.onend = null;
          recognitionRef.current.abort();
        } catch (err) {
          console.warn("Error aborting speech recognition on unmount:", err);
        }
      }
    };
  }, []);

  const toggleSpeechToText = (field: 'landmark' | 'description' | 'reporterName') => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    setSpeechError(null);

    if (!SpeechRecognition) {
      setSpeechError(t.micNotSupported || "Voice speech recognition is not supported in this browser. Please use Google Chrome or another supported browser.");
      return;
    }

    if (listeningField === field) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onstart = null;
          recognitionRef.current.onresult = null;
          recognitionRef.current.onerror = null;
          recognitionRef.current.onend = null;
          recognitionRef.current.abort();
        } catch (err) {
          console.warn("Error aborting speech recognition:", err);
        }
        recognitionRef.current = null;
      }
      setListeningField(null);
      return;
    }

    // Stop and clean up existing if any
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onstart = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch (err) {
        console.warn("Error aborting previous speech recognition:", err);
      }
      recognitionRef.current = null;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      
      const langMap: Record<Language, string> = {
        en: 'en-IN',
        hi: 'hi-IN',
        mr: 'mr-IN'
      };
      recognition.lang = langMap[lang] || 'en-IN'; 
      
      recognition.onstart = () => {
        setListeningField(field);
        setSpeechError(null);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (field === 'landmark') {
          setLandmark(prev => prev ? `${prev} ${transcript}` : transcript);
        } else if (field === 'description') {
          setDescription(prev => prev ? `${prev} ${transcript}` : transcript);
        } else if (field === 'reporterName') {
          setReporterName(prev => prev ? `${prev} ${transcript}` : transcript);
        }
      };

      recognition.onerror = (e: any) => {
        console.warn("Speech Recognition error event:", e);
        if (e.error === 'aborted') {
          setListeningField(null);
          return;
        }
        
        if (e.error === 'not-allowed') {
          setSpeechError(t.micDenied || "Microphone access denied. Please click the microphone/lock icon in your browser's address bar to grant permissions, or open this application in a new tab to bypass iframe sandbox restrictions.");
        } else if (e.error === 'no-speech') {
          setSpeechError(t.micNoSpeech || "No speech detected. Please try speaking closer to your microphone.");
        } else if (e.error === 'service-not-allowed') {
          setSpeechError("Speech recognition is blocked in this browser. This usually happens inside embedded previews. Please open the application in a new tab to bypass iframe sandbox restrictions.");
        } else if (e.error === 'audio-capture') {
          setSpeechError("No microphone detected. Please plug in a microphone or verify your device's audio settings.");
        } else {
          setSpeechError(`${t.micFailed || 'Speech recognition failed: '}${e.error || 'Unknown error'}`);
        }
        setListeningField(null);
      };

      recognition.onend = () => {
        setListeningField(null);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err: any) {
      console.warn("Failed to start speech recognition:", err);
      setSpeechError(`${t.micFailed || 'Speech recognition failed: '}${err.message || 'Unknown error'}`);
      setListeningField(null);
    }
  };
  
  // Image states
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [photoMime, setPhotoMime] = useState<string | null>(null);
  const [visionAnalysis, setVisionAnalysis] = useState<string | null>(null);
  const [isAnalyzingVision, setIsAnalyzingVision] = useState<boolean>(false);

  // Submission / Loading / Success States
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitResult, setSubmitResult] = useState<GeminiResponse | null>(null);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [escalationLetter, setEscalationLetter] = useState<string | null>(null);
  const [isGeneratingLetter, setIsGeneratingLetter] = useState<boolean>(false);
  const [copyLetterSuccess, setCopyLetterSuccess] = useState<boolean>(false);

  const analyzeVision = async (base64: string, mime: string) => {
    setVisionAnalysis(null);
    setIsAnalyzingVision(true);
    try {
      const prompt = `You are a Mumbai BMC civic inspector. Analyze this photo and identify: 1) Exact issue type 2) Severity: Low/Medium/High/Critical 3) Estimated repair time 4) Exact BMC department responsible 5) Immediate safety risk to citizens 6) Confidence percentage. Be specific to Mumbai.

Please output your professional inspection report clearly and concisely. 

At the very bottom of your response, output a single separate line containing a raw JSON object (with no markdown code blocks around it) with keys "issueType" and "severity" so our system can auto-fill fields. 
The "issueType" key must be mapped to one of these exact string values:
- "Waterlogging / Flooding"
- "Water Shortage / Supply Outage"
- "Pothole Damage"
- "Broken Streetlight"
- "Unmanaged Garbage / Waste"
- "Water Pipeline Burst"
- "Fallen Tree / Branches"
- "Blocked Stormwater Drain"

The "severity" key must be mapped to one of these exact string values: "Low", "Medium", or "Critical" (map "High" to "Critical" or "Medium" as appropriate).
Example last line: {"issueType": "Pothole Damage", "severity": "Critical"}`;
      
      const imagePart = {
        inlineData: {
          mimeType: mime,
          data: base64
        }
      };
      const textPart = {
        text: prompt
      };
      
      console.log("[Gemini API Request] analyzeVision image payload size:", base64.length, "mimeType:", mime);
      console.log("[Gemini API Request] analyzeVision text prompt:", prompt);
      const aiClient = getAiClient();
      if (!aiClient) {
        throw new Error("Gemini API key is not configured. Please add your key in Settings.");
      }
      const response = await aiClient.models.generateContent({
        model: "gemini-3.5-flash",
        contents: { parts: [imagePart, textPart] }
      });
      console.log("[Gemini API Response] analyzeVision output response text:", response?.text);
      
      if (response && response.text) {
        const rawText = response.text;
        const lines = rawText.split('\n');
        
        let detectedIssueType = '';
        let detectedSeverity = '';
        
        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
            try {
              const parsed = JSON.parse(trimmed);
              if (parsed.issueType) detectedIssueType = parsed.issueType;
              if (parsed.severity) detectedSeverity = parsed.severity;
            } catch (e) {
              console.warn("Failed to parse inline JSON line:", trimmed, e);
            }
          }
        }
        
        // Remove any JSON lines from the visible report
        const cleanLines = lines.filter(line => !line.trim().startsWith('{'));
        const cleanText = cleanLines.join('\n').trim();
        
        setVisionAnalysis(cleanText);
        
        // Auto-fill form dropdowns!
        if (detectedIssueType) {
          setIssueType(detectedIssueType);
        }
        if (detectedSeverity) {
          setSeverity(detectedSeverity as 'Critical' | 'Medium' | 'Low');
        }
      } else {
        setVisionAnalysis("No response from Gemini Vision. Please try again.");
      }
    } catch (err: any) {
      console.warn("Vision analysis error:", err);
      setVisionAnalysis(`Failed to run Gemini Vision Analysis: ${err.message || err}`);
    } finally {
      setIsAnalyzingVision(false);
    }
  };

  const generateEscalationLetterAsync = async (deptName: string) => {
    setIsGeneratingLetter(true);
    try {
      const letterPrompt = `You are a professional citizen advocacy AI. Write a formal government escalation letter addressed to the specific BMC Ward Officer and assigned department: ${deptName}. Include issue type: ${issueType}, location: ${landmark} in Ward ${ward}, severity: ${severity}, date: ${new Date().toLocaleDateString()}, time: ${new Date().toLocaleTimeString()}, citizen name: ${reporterName || 'Concerned Citizen'}. Close with exactly: "Immediate action required within 48 hours as per BMC SLA guidelines." Make it formal, official, and highly professional.`;
      const responseText = await callGemini(letterPrompt);
      if (responseText) {
        setEscalationLetter(responseText);
      } else {
        setEscalationLetter(generateDefaultEscalationLetter(issueType, ward, landmark, severity, reporterName));
      }
    } catch (e) {
      console.warn("Error generating letter:", e);
      setEscalationLetter(generateDefaultEscalationLetter(issueType, ward, landmark, severity, reporterName));
    } finally {
      setIsGeneratingLetter(false);
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Pre-fill if a pin was clicked in Map view
  React.useEffect(() => {
    if (selectedPin) {
      const fullWard = MUMBAI_WARDS.find(w => w.code === selectedPin.wardCode);
      if (fullWard) {
        setWard(fullWard.name);
      }
      // Autofill issue type based on pin type
      if (selectedPin.issueType === 'flood') setIssueType('Waterlogging / Flooding');
      else if (selectedPin.issueType === 'pothole') setIssueType('Pothole Damage');
      else if (selectedPin.issueType === 'lights') setIssueType('Broken Streetlight');
      else if (selectedPin.issueType === 'garbage') setIssueType('Unmanaged Garbage / Waste');
      else if (selectedPin.issueType === 'water') setIssueType('Water Shortage / Supply Outage');

      setDescription(selectedPin.description);
      setSeverity(selectedPin.riskLevel);
      
      // Calculate latitude/longitude from pin x/y coordinates
      const calculatedLat = 19.26 - ((selectedPin.y - 80) / 720) * (19.26 - 18.89);
      const calculatedLng = 72.75 + ((selectedPin.x - 50) / 470) * (72.94 - 72.75);
      setLat(calculatedLat);
      setLng(calculatedLng);

      onClearSelectedPin(); // Consume selection
    }
  }, [selectedPin]);

  // Handle file select
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        setPhotoPreview(URL.createObjectURL(file));
        setPhotoBase64(base64);
        setPhotoMime(file.type);
        analyzeVision(base64, file.type);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        setPhotoPreview(URL.createObjectURL(file));
        setPhotoBase64(base64);
        setPhotoMime(file.type);
        analyzeVision(base64, file.type);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePhoto = () => {
    setPhotoPreview(null);
    setPhotoBase64(null);
    setPhotoMime(null);
    setVisionAnalysis(null);
    setIsAnalyzingVision(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueType || !ward || !landmark || !description) {
      setErrorMessage('Please fill out all required fields.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const wardCode = ward.split(' ')[0] || 'GN';
    const finalLat = lat || getWardLatLngFallback(wardCode).lat;
    const finalLng = lng || getWardLatLngFallback(wardCode).lng;

    const finalPhotoBase64 = photoBase64 && photoMime ? `data:${photoMime};base64,${photoBase64}` : undefined;

    const reportObj: IssueReport = {
      issueType,
      ward,
      landmark,
      description,
      photoUrl: photoPreview,
      severity,
      reporterName: reporterName || undefined
    };

    // Prompt construction for Gemini
    const prompt = `Analyze this Mumbai civic issue report:
Issue Type: ${issueType}
Ward: ${ward}
Nearest Landmark/Area: ${landmark}
User Description: ${description}
Reporter-Declared Severity: ${severity}

${photoBase64 ? 'Please analyze the attached image (showing the damage) along with the text details.' : ''}

Provide your analysis strictly in a raw valid JSON object. Do not wrap the JSON inside markdown blocks (do not use \`\`\`json). Return a JSON object with exactly the following keys and structure:
{
  "issueCategory": "Specific sub-category name (e.g. Silt Blocked Drain, Highway Asphalt Cracking)",
  "priorityScore": [Number from 1-10],
  "monsoonRisk": "Brief description of monsoon implications specifically in this area",
  "bmcDepartment": "Recommended Mumbai Municipal Department responsible (e.g., BMC Ward H/West Sewerage Division)",
  "contact": "Recommended phone contact for immediate grievance (always include BMC hotline 1916 and/or realistic ward phone)",
  "resolutionTime": "Estimated standard hours/days to fix under heavy rain conditions (e.g., '12-24 Hours', '2 Days')",
  "aiInsight": "Technical civic insight explaining Mumbai-specific geographic or infrastructure patterns (e.g., reference rivers like Mithi/Dahisar/Oshiwara, low-lying catchments, high tide backflows, construction-site mudflows)",
  "actionTaken": "Emergency response actions triggered automatically by NagarAI in the BMC telemetry database"
}`;

    try {
      // Build the content payload (either text prompt, or text + image)
      const inputContents = photoBase64 && photoMime ? {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: photoMime,
              data: photoBase64
            }
          }
        ]
      } : prompt;

      const responseText = await callGemini(inputContents);

      if (responseText) {
        // Parse JSON safely
        let cleanedText = responseText.trim();
        // Strip markdown backticks if returned
        if (cleanedText.startsWith('```')) {
          cleanedText = cleanedText.replace(/^```(json)?/, '').replace(/```$/, '').trim();
        }

        const parsedResult: GeminiResponse = JSON.parse(cleanedText);
        setSubmitResult(parsedResult);

        // Add to global live feed in Dashboard
        onAddReportToFeed({
          issueType,
          wardCode,
          landmark,
          bmcDept: parsedResult.bmcDepartment,
          aiInsight: visionAnalysis ? `[Vision Analysis] ${visionAnalysis}` : parsedResult.aiInsight,
          status: severity === 'Critical' ? 'Critical' : 'Pending',
          severity: severity,
          photoBase64: finalPhotoBase64,
          lat: finalLat,
          lng: finalLng
        });

        generateEscalationLetterAsync(parsedResult.bmcDepartment);

      } else {
        // Fallback Response
        const fallback = generateIssueFallback(reportObj);
        // Simulate minor delay for realistic feel
        await new Promise(resolve => setTimeout(resolve, 1500));
        setSubmitResult(fallback);

        onAddReportToFeed({
          issueType,
          wardCode,
          landmark,
          bmcDept: fallback.bmcDepartment,
          aiInsight: visionAnalysis ? `[Vision Analysis] ${visionAnalysis}` : fallback.aiInsight,
          status: severity === 'Critical' ? 'Critical' : 'Pending',
          severity: severity,
          photoBase64: finalPhotoBase64,
          lat: finalLat,
          lng: finalLng
        });

        generateEscalationLetterAsync(fallback.bmcDepartment);
      }
      setIsSuccess(true);
    } catch (err: any) {
      console.error('Error during report analysis:', err);
      // Fallback gracefully on parsing/network errors to keep user workflow intact
      const fallback = generateIssueFallback(reportObj);
      setSubmitResult(fallback);
      setIsSuccess(true);

      onAddReportToFeed({
        issueType,
        wardCode,
        landmark,
        bmcDept: fallback.bmcDepartment,
        aiInsight: visionAnalysis ? `[Vision Analysis] ${visionAnalysis}` : fallback.aiInsight,
        status: severity === 'Critical' ? 'Critical' : 'Pending',
        severity: severity,
        photoBase64: finalPhotoBase64,
        lat: finalLat,
        lng: finalLng
      });

      generateEscalationLetterAsync(fallback.bmcDepartment);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetForm = () => {
    setIssueType('');
    setWard('');
    setLandmark('');
    setDescription('');
    setSeverity('Medium');
    setReporterName('');
    handleRemovePhoto();
    setSubmitResult(null);
    setIsSuccess(false);
    setErrorMessage(null);
  };

  return (
    <div className="w-full max-w-4xl mx-auto h-full overflow-y-auto custom-scrollbar pr-1 pb-10 animate-[fadeUp_0.4s_ease-out]">
      
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-brand-orange" />
            {t.formTitle}
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">{t.formSubtitle}</p>
        </div>
        
        {/* Status indicator */}
        {!apiKey && (
          <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-lg text-[11px] text-amber-400 font-mono">
            <ShieldAlert className="w-4 h-4 animate-pulse shrink-0" />
            <span>Key unset. Running in local fallback mode.</span>
          </div>
        )}
      </div>

      {/* Main content split based on submission status */}
      {!isSuccess ? (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5 select-none relative">
          
          {/* Speech-to-Text Error Banner */}
          {speechError && (
            <div className="col-span-1 md:col-span-2 bg-red-500/10 border border-red-500/30 px-3.5 py-2.5 rounded-lg text-xs text-red-400 font-mono flex items-start gap-2.5 select-text relative">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1 pr-6">
                <span className="font-bold block mb-0.5">Microphone Status Indicator:</span>
                <span className="leading-relaxed">{speechError}</span>
              </div>
              <button
                type="button"
                onClick={() => setSpeechError(null)}
                className="absolute top-2.5 right-2.5 text-gray-400 hover:text-white transition-colors cursor-pointer"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Left Column: Form Details */}
          <div className="space-y-4 bg-brand-navy-light border border-brand-navy-border p-5 rounded-xl">
            <h3 className="text-sm font-display font-semibold text-white tracking-wide uppercase border-b border-brand-navy-border pb-2">
              {t.issueParameters || 'Issue Parameters'}
            </h3>

            {/* Issue Type */}
            <div>
              <label className="block text-xs font-mono text-gray-400 uppercase mb-1.5">{t.issueType || 'Issue Type'} <span className="text-brand-orange">*</span></label>
              <select
                required
                value={issueType}
                onChange={(e) => setIssueType(e.target.value)}
                className="w-full bg-brand-navy border border-brand-navy-border hover:border-slate-700 focus:border-brand-orange focus:ring-1 focus:ring-brand-orange rounded-lg px-3 py-2 text-sm text-white transition-all cursor-pointer outline-none"
              >
                <option value="" disabled>{t.selectIssueType || '-- Choose Issue Type --'}</option>
                <option value="Waterlogging / Flooding">🌊 Waterlogging / Flooding</option>
                <option value="Water Shortage / Supply Outage">💧 Water Shortage / Outage</option>
                <option value="Pothole Damage">🕳️ Potholes on Road</option>
                <option value="Broken Streetlight">💡 Broken Streetlight</option>
                <option value="Unmanaged Garbage / Waste">🗑️ Garbage Accumulation</option>
                <option value="Water Pipeline Burst">🚰 Water Pipeline Burst</option>
                <option value="Fallen Tree / Branches">🌳 Fallen Tree / Blockage</option>
                <option value="Blocked Stormwater Drain">⛈️ Blocked Drain</option>
              </select>
            </div>

            {/* Ward Selector */}
            <div>
              <label className="block text-xs font-mono text-gray-400 uppercase mb-1.5">{t.mumbaiMunicipalWard || 'Mumbai Municipal Ward'} <span className="text-brand-orange">*</span></label>
              <select
                required
                value={ward}
                onChange={(e) => setWard(e.target.value)}
                className="w-full bg-brand-navy border border-brand-navy-border hover:border-slate-700 focus:border-brand-orange focus:ring-1 focus:ring-brand-orange rounded-lg px-3 py-2 text-sm text-white transition-all cursor-pointer outline-none"
              >
                <option value="" disabled>{t.selectWard || '-- Select 24 BMC Wards --'}</option>
                {MUMBAI_WARDS.map(w => (
                  <option key={w.code} value={w.name}>{w.name}</option>
                ))}
              </select>
            </div>

            {/* Nearest Landmark */}
            <div>
              <label className="block text-xs font-mono text-gray-400 uppercase mb-1.5 flex items-center justify-between">
                <span>{t.nearestLandmark || 'Nearest Landmark / Street Name'} <span className="text-brand-orange">*</span></span>
                {listeningField === 'landmark' && <span className="text-[10px] text-brand-orange animate-pulse font-mono lowercase">listening...</span>}
              </label>
              <div className="flex gap-2">
                <input
                  required
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder={t.landmarkPlaceholder || "e.g. Near Bandra Station West, opposite McD"}
                  className="flex-1 bg-brand-navy border border-brand-navy-border hover:border-slate-700 focus:border-brand-orange focus:ring-1 focus:ring-brand-orange rounded-lg px-3 py-2 text-sm text-white transition-all outline-none"
                />
                <button
                  type="button"
                  onClick={() => toggleSpeechToText('landmark')}
                  className={`px-3 rounded-lg border transition-all duration-200 cursor-pointer flex items-center justify-center ${
                    listeningField === 'landmark'
                      ? 'bg-red-500/20 border-red-500 text-red-400 animate-pulse'
                      : 'bg-slate-900 border-brand-navy-border text-gray-400 hover:text-white hover:bg-slate-800'
                  }`}
                  title="Speak to enter landmark"
                >
                  {listeningField === 'landmark' ? <MicOff className="w-4.5 h-4.5 text-red-400" /> : <Mic className="w-4.5 h-4.5" />}
                </button>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-mono text-gray-400 uppercase mb-1.5 flex items-center justify-between">
                <span>{t.descriptionImpact || 'Description & Impact'} <span className="text-brand-orange">*</span></span>
                {listeningField === 'description' && <span className="text-[10px] text-brand-orange animate-pulse font-mono lowercase">listening...</span>}
              </label>
              <div className="flex gap-2 items-start">
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t.descriptionPlaceholder || "Describe current severity, water height, traffic speed, or pedestrian hazards..."}
                  className="flex-1 bg-brand-navy border border-brand-navy-border hover:border-slate-700 focus:border-brand-orange focus:ring-1 focus:ring-brand-orange rounded-lg px-3 py-2 text-sm text-white transition-all outline-none resize-none"
                />
                <button
                  type="button"
                  onClick={() => toggleSpeechToText('description')}
                  className={`p-3 rounded-lg border transition-all duration-200 cursor-pointer flex items-center justify-center ${
                    listeningField === 'description'
                      ? 'bg-red-500/20 border-red-500 text-red-400 animate-pulse h-[84px]'
                      : 'bg-slate-900 border-brand-navy-border text-gray-400 hover:text-white hover:bg-slate-800 h-[84px]'
                  }`}
                  title="Speak to enter description"
                >
                  {listeningField === 'description' ? <MicOff className="w-4.5 h-4.5 text-red-400" /> : <Mic className="w-4.5 h-4.5" />}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Media, Severity & Submit */}
          <div className="space-y-4 flex flex-col justify-between">
            <div className="bg-brand-navy-light border border-brand-navy-border p-5 rounded-xl flex-1 space-y-4">
              <h3 className="text-sm font-display font-semibold text-white tracking-wide uppercase border-b border-brand-navy-border pb-2">
                {t.verificationSeverity || 'Verification & Severity'}
              </h3>

              {/* Photo Upload Area */}
              <div>
                <label className="block text-xs font-mono text-gray-400 uppercase mb-2">{t.photoProof || 'Photo Proof (Supports AI Analysis)'}</label>
                
                {!photoPreview ? (
                  <div
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-800 hover:border-brand-orange/40 bg-brand-navy/50 hover:bg-brand-navy/90 rounded-xl p-6 text-center cursor-pointer transition-all duration-300 flex flex-col items-center justify-center min-h-[140px] group"
                  >
                    <Upload className="w-7 h-7 text-gray-500 group-hover:text-brand-orange transition-colors mb-2 animate-bounce" />
                    <span className="text-xs text-gray-300 font-medium">
                      {t.dragDropText ? (
                        <>
                          {t.dragDropText.split('browse')[0]}
                          <span className="text-brand-orange">browse</span>
                          {t.dragDropText.split('browse')[1] || ''}
                        </>
                      ) : (
                        <>Drag and drop image or <span className="text-brand-orange">browse</span></>
                      )}
                    </span>
                    <span className="text-[10px] text-gray-500 font-mono mt-1">{t.fileFormats || 'Supports PNG, JPG, JPEG'}</span>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept="image/*"
                      className="hidden"
                    />
                  </div>
                ) : (
                  <div className="relative rounded-xl border border-brand-navy-border overflow-hidden bg-brand-navy h-[140px] flex items-center justify-center">
                    <img src={photoPreview} alt="Preview" className="h-full object-contain" />
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white p-1 rounded-full text-xs shadow-lg cursor-pointer transition-colors"
                      title="Remove image"
                    >
                      ✕
                    </button>
                  </div>
                )}

                {/* Gemini Vision Analysis Result */}
                {(isAnalyzingVision || visionAnalysis) && (
                  <div className="mt-3 bg-blue-500/5 border border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.15)] rounded-xl p-4 text-xs space-y-2 select-text font-sans">
                    <div className="flex items-center justify-between border-b border-blue-500/20 pb-1.5">
                      <span className="font-semibold text-blue-400 flex items-center gap-1.5 font-mono uppercase tracking-wider">
                        <Loader2 className={`w-3.5 h-3.5 text-blue-400 ${isAnalyzingVision ? 'animate-spin' : ''}`} />
                        🔍 Gemini Vision Analysis — Auto Detected
                      </span>
                      {isAnalyzingVision && <span className="text-[10px] text-blue-400 font-mono">Calling Gemini AI...</span>}
                    </div>
                    {isAnalyzingVision ? (
                      <div className="text-gray-400 italic flex items-center gap-2">
                        <span>Calling Gemini AI: Decoding pixels and inspecting civic elements...</span>
                      </div>
                    ) : (
                      <div className="text-gray-200 leading-relaxed font-sans whitespace-pre-wrap">
                        {visionAnalysis}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Severity Selector */}
              <div>
                <label className="block text-xs font-mono text-gray-400 uppercase mb-2">{t.grievanceSeverity || 'Grievance Severity'}</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Low', 'Medium', 'Critical'] as const).map((level) => {
                    const isSelected = severity === level;
                    const borderColors = level === 'Critical' ? 'border-red-500/20' : level === 'Medium' ? 'border-amber-500/20' : 'border-emerald-500/20';
                    const bgColors = level === 'Critical' ? 'bg-red-500/10 text-red-400' : level === 'Medium' ? 'bg-amber-500/10 text-amber-400' : 'bg-emerald-500/10 text-emerald-400';
                    const selectBg = level === 'Critical' ? 'bg-red-500 text-white shadow-[0_0_12px_rgba(239,68,68,0.3)]' : level === 'Medium' ? 'bg-amber-500 text-white shadow-[0_0_12px_rgba(245,158,11,0.3)]' : 'bg-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.3)]';
                    
                    const localizedLevel = level === 'Critical' ? (t.critical || 'CRITICAL') : level === 'Medium' ? (t.medium || 'MEDIUM') : (t.low || 'LOW');

                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setSeverity(level)}
                        className={`py-2 px-3 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer border ${
                          isSelected ? selectBg : `bg-brand-navy ${borderColors} text-gray-400 hover:bg-slate-900`
                        }`}
                      >
                        {localizedLevel.toUpperCase()}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Name */}
              <div>
                <label className="block text-xs font-mono text-gray-400 uppercase mb-1.5 flex items-center justify-between">
                  <span>{t.reporterNameLabel || 'Reporter Name (Optional)'}</span>
                  {listeningField === 'reporterName' && <span className="text-[10px] text-brand-orange animate-pulse font-mono lowercase">listening...</span>}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    placeholder={t.reporterNamePlaceholder || "Anonymous Commuter"}
                    className="flex-1 bg-brand-navy border border-brand-navy-border hover:border-slate-700 focus:border-brand-orange focus:ring-1 focus:ring-brand-orange rounded-lg px-3 py-2 text-sm text-white transition-all outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => toggleSpeechToText('reporterName')}
                    className={`px-3 rounded-lg border transition-all duration-200 cursor-pointer flex items-center justify-center ${
                      listeningField === 'reporterName'
                        ? 'bg-red-500/20 border-red-500 text-red-400 animate-pulse'
                        : 'bg-slate-900 border-brand-navy-border text-gray-400 hover:text-white hover:bg-slate-800'
                    }`}
                    title="Speak to enter name"
                  >
                    {listeningField === 'reporterName' ? <MicOff className="w-4.5 h-4.5 text-red-400" /> : <Mic className="w-4.5 h-4.5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <p className="text-red-400 text-xs font-mono bg-red-500/15 border border-red-500/20 p-2.5 rounded-lg">
                ⚠️ {errorMessage}
              </p>
            )}

            {/* Submit Actions */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-brand-orange hover:bg-brand-orange-hover text-white rounded-xl font-display font-bold text-sm tracking-wider shadow-[0_0_20px_rgba(249,115,22,0.2)] hover:shadow-[0_0_25px_rgba(249,115,22,0.35)] transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer disabled:bg-slate-800 disabled:text-gray-500 disabled:shadow-none"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t.analyzingBtn || 'MAPPING STORM CORRIDORS...'}</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>{t.submitFormBtn || 'SUBMIT REPORT TO Ward Dispatch'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        /* SUCCESS & AI REPORT ANALYSIS VIEW */
        <div className="bg-brand-navy-light border border-brand-orange/20 rounded-xl p-6 shadow-[0_0_30px_rgba(249,115,22,0.06)] space-y-6 select-none animate-[fadeUp_0.4s_ease-out]">
          
          {/* Top Banner */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-brand-navy-border pb-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-full text-emerald-400">
                <CheckCircle className="w-7 h-7" />
              </div>
              <div>
                <span className="text-[10px] text-emerald-400 font-mono font-bold uppercase tracking-widest bg-emerald-500/10 px-2 py-0.5 rounded">
                  AI Verified & Dispatched
                </span>
                <h3 className="font-display font-bold text-lg text-white mt-1">Grievance Registered Successfully</h3>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 font-mono">Telemetry Urgency:</span>
              <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded ${
                submitResult?.priorityScore && submitResult.priorityScore >= 8
                  ? 'bg-red-500/15 text-red-400 border border-red-500/25'
                  : 'bg-amber-500/15 text-amber-400 border border-amber-500/25'
              }`}>
                {submitResult?.priorityScore}/10 PRIORITY
              </span>
            </div>
          </div>

          {/* AI Result Details */}
          {submitResult && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              
              {/* Left Box: Department & Dispatch Info */}
              <div className="space-y-4">
                
                {/* Ward Category */}
                <div className="flex items-start gap-3 bg-brand-navy p-3.5 rounded-lg border border-brand-navy-border">
                  <FileText className="w-5 h-5 text-brand-orange shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] text-gray-500 font-mono uppercase tracking-wider block">Grievance Classification</span>
                    <span className="text-xs text-gray-200 font-medium">{submitResult.issueCategory}</span>
                  </div>
                </div>

                {/* BMC Department */}
                <div className="flex items-start gap-3 bg-brand-navy p-3.5 rounded-lg border border-brand-navy-border">
                  <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] text-gray-500 font-mono uppercase tracking-wider block">Assigned BMC Department</span>
                    <span className="text-xs text-red-400 font-semibold">{submitResult.bmcDepartment}</span>
                  </div>
                </div>

                {/* Contact Hotline */}
                <div className="flex items-start gap-3 bg-brand-navy p-3.5 rounded-lg border border-brand-navy-border">
                  <Phone className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] text-gray-500 font-mono uppercase tracking-wider block">Emergency Escalation Hotlines</span>
                    <span className="text-xs text-emerald-400 font-bold font-mono">{submitResult.contact}</span>
                  </div>
                </div>

                {/* Estimated Resolution Time */}
                <div className="flex items-start gap-3 bg-brand-navy p-3.5 rounded-lg border border-brand-navy-border">
                  <Clock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] text-gray-500 font-mono uppercase tracking-wider block">Monsoon Target SLA</span>
                    <span className="text-xs text-amber-400 font-bold font-mono">{submitResult.resolutionTime}</span>
                  </div>
                </div>
              </div>

              {/* Right Box: AI Insight & Geo analysis */}
              <div className="flex flex-col gap-4">
                
                {/* Monsoon Risk */}
                <div className="bg-amber-500/5 border border-amber-500/20 p-4 rounded-lg">
                  <span className="text-[10px] text-amber-400 font-mono uppercase tracking-wider block font-bold">Monsoon Danger Matrix</span>
                  <p className="text-xs text-gray-300 mt-1.5 leading-relaxed">{submitResult.monsoonRisk}</p>
                </div>

                {/* AI Civic Insight */}
                <div className="bg-brand-navy border border-brand-navy-border p-4 rounded-lg flex-1">
                  <span className="text-[10px] text-brand-orange font-mono uppercase tracking-wider block font-bold flex items-center gap-1">
                    <Lightbulb className="w-3.5 h-3.5 text-brand-orange" />
                    AI Civic Hydrology Insight
                  </span>
                  <p className="text-xs text-gray-300 mt-2 leading-relaxed italic">
                    "{submitResult.aiInsight}"
                  </p>
                </div>

                {/* Action Taken */}
                <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-lg">
                  <span className="text-[10px] text-gray-400 font-mono uppercase block">System Log: Action Triggered</span>
                  <p className="text-xs font-mono text-emerald-400 mt-1">{submitResult.actionTaken}</p>
                </div>
              </div>
            </div>
          )}

          {/* Formal Escalation Letter Block */}
          <div className="mt-6 border border-slate-800 bg-brand-navy/40 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between border-b border-slate-800/80 pb-3 gap-2">
              <div className="flex items-center gap-2">
                <span className="bg-red-500/10 text-red-500 border border-red-500/20 text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded">
                  ESCALATED
                </span>
                <span className="text-xs text-gray-400 font-mono">
                  Sent to: <span className="text-red-400 font-semibold">{submitResult?.bmcDepartment || 'BMC Ward Officer'}</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (escalationLetter) {
                      navigator.clipboard.writeText(escalationLetter);
                      setCopyLetterSuccess(true);
                      setTimeout(() => setCopyLetterSuccess(false), 2000);
                    }
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 rounded-lg text-xs font-mono text-gray-300 hover:text-white transition-all cursor-pointer"
                >
                  <span>📋</span>
                  <span>{copyLetterSuccess ? 'Copied!' : 'Copy Letter'}</span>
                </button>

                {escalationLetter && (
                  <a
                    href={`https://api.whatsapp.com/send?text=${encodeURIComponent(escalationLetter)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/30 rounded-lg text-xs font-mono text-emerald-400 hover:text-emerald-300 transition-all cursor-pointer"
                  >
                    <span>💬</span>
                    <span>WhatsApp</span>
                  </a>
                )}
              </div>
            </div>

            {isGeneratingLetter ? (
              <div className="flex flex-col items-center justify-center py-8 space-y-2 text-xs text-gray-400">
                <Loader2 className="w-6 h-6 animate-spin text-brand-orange" />
                <span className="font-mono">Drafting Formal escalation brief with MCGM protocol...</span>
              </div>
            ) : (
              <div className="bg-[#FAF6F0] border-l-4 border-amber-600/80 p-5 rounded-lg font-serif text-xs text-gray-900 leading-relaxed whitespace-pre-wrap select-text max-h-[300px] overflow-y-auto custom-scrollbar shadow-lg">
                <div className="border-b border-gray-300 pb-2 mb-3 text-center">
                  <span className="text-[10px] uppercase font-sans font-bold tracking-widest text-amber-800 block">Municipal Corporation of Greater Mumbai (MCGM)</span>
                  <span className="text-[9px] uppercase font-sans text-gray-500 tracking-wider">Citizen Grievance Redressal Escalation Protocol</span>
                </div>
                {escalationLetter}
              </div>
            )}
          </div>

          {/* Action Footer */}
          <div className="border-t border-brand-navy-border pt-4 flex justify-end">
            <button
              onClick={handleResetForm}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer font-display"
            >
              SUBMIT NEW GRIVANCE
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
