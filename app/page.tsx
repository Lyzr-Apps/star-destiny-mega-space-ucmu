'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { Progress } from '@/components/ui/progress'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import { GiCrystalBall, GiMagicSwirl, GiHeartInside } from 'react-icons/gi'
import { FiSend, FiDownload, FiShare2, FiHeart, FiAlertTriangle, FiUser, FiStar, FiArrowLeft, FiMessageCircle, FiX, FiSearch, FiPlus, FiTrash2, FiClock, FiChevronRight } from 'react-icons/fi'
import { BsStars, BsShieldCheck, BsLightning } from 'react-icons/bs'
import { HiSparkles } from 'react-icons/hi'
import { RiMagicLine } from 'react-icons/ri'

// ─── Agent IDs ───────────────────────────────────────────────
const PREDICTION_AGENT_ID = '699319ccab1a9a8199c911e7'
const CARD_AGENT_ID = '699319a2b4b230a39d67e1ab'
const ADVISOR_AGENT_ID = '699319a225f124ed75877461'

// ─── TypeScript Interfaces ───────────────────────────────────
interface PredictionResult {
  id: string
  boyName: string
  girlName: string
  timestamp: string
  compatibility_score: number
  emotional_bond: {
    level: string
    description: string
  }
  boys_nature: {
    trustworthiness: string
    emotional_support: string
    intentions: string
  }
  future_prediction: string
  challenges: string[]
  emotional_investment: {
    his_investment: string
    her_investment: string
  }
  timeline: {
    stage: string
    description: string
  }[]
  summary: string
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  tip?: string
  timestamp: string
}

interface DestinyCardResult {
  imageUrl: string | null
  description: string
  message: string
}

type ViewState = 'input' | 'results' | 'history'

// ─── Sample Data ─────────────────────────────────────────────
const SAMPLE_PREDICTION: PredictionResult = {
  id: 'sample-1',
  boyName: 'Alexander',
  girlName: 'Isabella',
  timestamp: '2026-02-15T14:30:00.000Z',
  compatibility_score: 78,
  emotional_bond: {
    level: 'High',
    description: 'Their emotional wavelengths resonate at a profound level, creating an almost telepathic understanding between them. They intuitively sense each other\'s moods and needs.'
  },
  boys_nature: {
    trustworthiness: 'Alexander demonstrates strong reliability and consistency in his actions. He follows through on promises and maintains transparency in communication.',
    emotional_support: 'He provides a steady emotional anchor, offering comfort during turbulent times while encouraging growth and independence.',
    intentions: 'His intentions appear genuine and long-term oriented. He seeks to build a lasting foundation rather than pursuing fleeting connections.'
  },
  future_prediction: 'The stars reveal a journey of deepening connection over the coming months. A period of testing around month 3 will strengthen their resolve. By month 6, a significant milestone will mark their path forward together. The cosmic alignment favors their union through the remainder of the year.',
  challenges: [
    'Communication gaps during stressful periods may create temporary distance',
    'Balancing individual ambitions with relationship needs requires conscious effort',
    'External influences from social circles could test their trust foundation',
    'Different approaches to conflict resolution need harmonization'
  ],
  emotional_investment: {
    his_investment: 'Alexander invests deeply but cautiously, preferring to show love through actions rather than words. His emotional commitment runs deep beneath a composed exterior.',
    her_investment: 'Isabella leads with her heart, expressing emotions freely and openly. Her investment is passionate and wholehearted, sometimes outpacing his outward expressions.'
  },
  timeline: [
    { stage: 'Discovery', description: 'Initial spark and exploration of shared interests' },
    { stage: 'Deepening', description: 'Growing emotional intimacy and trust building' },
    { stage: 'Challenge', description: 'Testing period that strengthens the bond' },
    { stage: 'Commitment', description: 'A defining moment of mutual dedication' },
    { stage: 'Flourishing', description: 'Harmonious growth and shared vision emerges' }
  ],
  summary: 'Alexander and Isabella share a connection marked by deep emotional resonance and complementary energies. Their bond, while requiring navigation through communication challenges, holds strong potential for a lasting and meaningful partnership. The cosmic alignment favors their journey together.'
}

const SAMPLE_HISTORY: PredictionResult[] = [
  SAMPLE_PREDICTION,
  {
    id: 'sample-2',
    boyName: 'Marcus',
    girlName: 'Elena',
    timestamp: '2026-02-14T10:15:00.000Z',
    compatibility_score: 62,
    emotional_bond: { level: 'Medium', description: 'A growing connection with room for deeper understanding.' },
    boys_nature: { trustworthiness: 'Developing trust through consistent presence.', emotional_support: 'Learning to attune to emotional needs.', intentions: 'Genuine interest but still exploring the depth of commitment.' },
    future_prediction: 'A path of gradual growth awaits if both invest patience.',
    challenges: ['Pace differences in emotional expression', 'Need for more quality time together'],
    emotional_investment: { his_investment: 'Steady and growing investment.', her_investment: 'Open-hearted with some reservations.' },
    timeline: [
      { stage: 'Exploration', description: 'Getting to know the layers beneath the surface' },
      { stage: 'Growth', description: 'Building shared experiences and memories' },
      { stage: 'Decision', description: 'A turning point that defines the future' }
    ],
    summary: 'Marcus and Elena are on a path of discovery with moderate compatibility and room for growth.'
  },
  {
    id: 'sample-3',
    boyName: 'James',
    girlName: 'Sophia',
    timestamp: '2026-02-13T16:45:00.000Z',
    compatibility_score: 91,
    emotional_bond: { level: 'Intense', description: 'An extraordinarily rare connection that transcends ordinary bonds.' },
    boys_nature: { trustworthiness: 'Exemplary integrity and reliability.', emotional_support: 'Deeply attuned and nurturing.', intentions: 'Wholehearted commitment with long-term vision.' },
    future_prediction: 'The cosmos strongly favors this union. Expect beautiful milestones ahead.',
    challenges: ['Intensity of emotions may require grounding', 'Maintaining individuality within the strong bond'],
    emotional_investment: { his_investment: 'All-in, emotionally and spiritually.', her_investment: 'Equally profound and unwavering.' },
    timeline: [
      { stage: 'Ignition', description: 'An instant and powerful connection' },
      { stage: 'Harmony', description: 'Effortless synchronization of life paths' },
      { stage: 'Ascension', description: 'Rising together to new heights' },
      { stage: 'Eternal', description: 'A bond that transcends ordinary timelines' }
    ],
    summary: 'James and Sophia share an exceptional bond with near-perfect cosmic alignment.'
  }
]

// ─── Markdown Renderer ──────────────────────────────────────
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-foreground">{part}</strong>
    ) : (
      <span key={i}>{part}</span>
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ─── Score Gauge Component ───────────────────────────────────
function ScoreGauge({ score, animated }: { score: number; animated: number }) {
  const radius = 45
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (animated / 100) * circumference
  const getColor = (val: number) => {
    if (val > 80) return 'hsl(36, 60%, 31%)'
    if (val > 60) return 'hsl(120, 40%, 40%)'
    if (val > 30) return 'hsl(45, 70%, 50%)'
    return 'hsl(0, 63%, 40%)'
  }
  const color = getColor(animated)

  return (
    <div className="relative w-48 h-48 mx-auto">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={radius} stroke="hsl(20, 18%, 16%)" strokeWidth="8" fill="none" />
        <circle cx="50" cy="50" r={radius} stroke={color} strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} className="score-circle" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-5xl font-bold font-serif" style={{ color }}>{animated}</span>
        <span className="text-[10px] text-muted-foreground uppercase tracking-[0.2em] mt-1">Compatibility</span>
      </div>
    </div>
  )
}

// ─── Timeline Component ──────────────────────────────────────
function TimelineSection({ timeline }: { timeline: { stage: string; description: string }[] }) {
  if (!Array.isArray(timeline) || timeline.length === 0) return null
  return (
    <div className="relative py-4">
      <div className="hidden md:block absolute top-8 left-0 right-0 h-0.5 bg-border" />
      <div className="flex flex-col md:flex-row md:justify-between relative gap-6 md:gap-2">
        {timeline.map((item, i) => (
          <div key={i} className="flex md:flex-col items-start md:items-center text-left md:text-center md:max-w-[150px] gap-3 md:gap-0 animate-fade-in-up" style={{ animationDelay: `${i * 150}ms` }}>
            <div className="w-8 h-8 min-w-[2rem] rounded-full bg-accent flex items-center justify-center md:mb-2 z-10 shadow-lg shadow-accent/20">
              <span className="text-xs font-bold text-accent-foreground">{i + 1}</span>
            </div>
            <div>
              <p className="text-xs font-semibold text-foreground">{item.stage}</p>
              <p className="text-xs text-muted-foreground mt-0.5 md:mt-1 leading-relaxed">{item.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Bond Level Badge ────────────────────────────────────────
function BondBadge({ level }: { level: string }) {
  const normalized = (level ?? '').toLowerCase()
  if (normalized === 'intense') {
    return <Badge className="bg-accent text-accent-foreground border-accent shadow-lg shadow-accent/30">{level}</Badge>
  }
  if (normalized === 'high') {
    return <Badge className="bg-emerald-900/50 text-emerald-300 border-emerald-700/50">{level}</Badge>
  }
  if (normalized === 'medium') {
    return <Badge className="bg-amber-900/40 text-amber-300 border-amber-700/50">{level}</Badge>
  }
  return <Badge variant="destructive">{level || 'Unknown'}</Badge>
}

// ─── Score Badge Helper ──────────────────────────────────────
function ScoreBadge({ score }: { score: number }) {
  if (score > 80) return <Badge className="bg-accent text-accent-foreground">{score}%</Badge>
  if (score > 60) return <Badge className="bg-emerald-900/50 text-emerald-300">{score}%</Badge>
  if (score > 30) return <Badge className="bg-amber-900/40 text-amber-300">{score}%</Badge>
  return <Badge variant="destructive">{score}%</Badge>
}

// ─── Loading Overlay ─────────────────────────────────────────
function LoadingOverlay() {
  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center">
      <div className="flex flex-col items-center gap-6">
        <div className="relative">
          <div className="w-24 h-24 rounded-full border-2 border-accent/30 animate-pulse-ring" />
          <div className="absolute inset-0 flex items-center justify-center">
            <GiCrystalBall className="w-10 h-10 text-accent animate-float" />
          </div>
        </div>
        <div className="text-center">
          <p className="text-lg font-serif text-foreground">Consulting the Stars...</p>
          <p className="text-sm text-muted-foreground mt-1">The Oracle is reading the cosmic patterns</p>
        </div>
        <div className="w-48 h-1 rounded-full overflow-hidden bg-muted">
          <div className="h-full animate-shimmer rounded-full" />
        </div>
      </div>
    </div>
  )
}

// ─── Main Page Component ─────────────────────────────────────
export default function Page() {
  // Core states
  const [view, setView] = useState<ViewState>('input')
  const [boyName, setBoyName] = useState('')
  const [girlName, setGirlName] = useState('')
  const [currentPrediction, setCurrentPrediction] = useState<PredictionResult | null>(null)
  const [history, setHistory] = useState<PredictionResult[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [sampleMode, setSampleMode] = useState(false)

  // Loading states
  const [predictionLoading, setPredictionLoading] = useState(false)
  const [cardLoading, setCardLoading] = useState(false)
  const [advisorLoading, setAdvisorLoading] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Error states
  const [predictionError, setPredictionError] = useState<string | null>(null)

  // Chat states
  const [chatOpen, setChatOpen] = useState(false)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')

  // Card states
  const [cardModalOpen, setCardModalOpen] = useState(false)
  const [destinyCard, setDestinyCard] = useState<DestinyCardResult | null>(null)

  // Score animation
  const [animatedScore, setAnimatedScore] = useState(0)

  // Clipboard feedback
  const [copiedFeedback, setCopiedFeedback] = useState(false)

  // Clear history confirmation
  const [clearConfirm, setClearConfirm] = useState(false)

  // Chat scroll ref
  const chatEndRef = useRef<HTMLDivElement>(null)

  // Load history from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('destiny_oracle_history')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) setHistory(parsed)
      } catch {
        // silently ignore corrupt data
      }
    }
  }, [])

  // Save history to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('destiny_oracle_history', JSON.stringify(history))
  }, [history])

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  // Sample mode effects
  const displayHistory = sampleMode ? SAMPLE_HISTORY : history
  const displayPrediction = sampleMode && view === 'results' && !currentPrediction ? SAMPLE_PREDICTION : currentPrediction

  useEffect(() => {
    if (sampleMode && view === 'input') {
      setBoyName('Alexander')
      setGirlName('Isabella')
    }
  }, [sampleMode, view])

  // ─── Core Functions ──────────────────────────────────────────
  const handleRevealDestiny = useCallback(async () => {
    if (!boyName.trim() || !girlName.trim()) return
    setPredictionLoading(true)
    setPredictionError(null)
    setActiveAgentId(PREDICTION_AGENT_ID)

    const message = `Analyze the relationship between the boy named "${boyName.trim()}" and the girl named "${girlName.trim()}". Generate a complete destiny prediction with all fields including compatibility_score, emotional_bond, boys_nature, future_prediction, challenges, emotional_investment, timeline, and summary.`

    const result = await callAIAgent(message, PREDICTION_AGENT_ID)

    if (result.success) {
      let parsed = result.response?.result
      if (!parsed || typeof parsed === 'string' || (typeof parsed === 'object' && Object.keys(parsed).length === 0)) {
        parsed = parseLLMJson(result.response?.result || result.response?.message || result.raw_response)
      }

      if (parsed && (parsed.compatibility_score !== undefined || parsed.summary)) {
        const prediction: PredictionResult = {
          id: Date.now().toString(),
          boyName: boyName.trim(),
          girlName: girlName.trim(),
          timestamp: new Date().toISOString(),
          compatibility_score: parsed.compatibility_score ?? 0,
          emotional_bond: {
            level: parsed.emotional_bond?.level ?? 'Unknown',
            description: parsed.emotional_bond?.description ?? ''
          },
          boys_nature: {
            trustworthiness: parsed.boys_nature?.trustworthiness ?? '',
            emotional_support: parsed.boys_nature?.emotional_support ?? '',
            intentions: parsed.boys_nature?.intentions ?? ''
          },
          future_prediction: parsed.future_prediction ?? '',
          challenges: Array.isArray(parsed.challenges) ? parsed.challenges : [],
          emotional_investment: {
            his_investment: parsed.emotional_investment?.his_investment ?? '',
            her_investment: parsed.emotional_investment?.her_investment ?? ''
          },
          timeline: Array.isArray(parsed.timeline) ? parsed.timeline.map((t: Record<string, unknown>) => ({
            stage: (t?.stage as string) ?? '',
            description: (t?.description as string) ?? ''
          })) : [],
          summary: parsed.summary ?? ''
        }

        setCurrentPrediction(prediction)
        setHistory(prev => [prediction, ...prev])
        setChatMessages([])
        setDestinyCard(null)
        setAnimatedScore(0)
        setView('results')
        setTimeout(() => setAnimatedScore(prediction.compatibility_score), 300)
      } else {
        setPredictionError('The stars are misaligned -- could not parse the prediction. Please try again.')
      }
    } else {
      setPredictionError(result.error || 'The stars are misaligned -- please try again.')
    }

    setPredictionLoading(false)
    setActiveAgentId(null)
  }, [boyName, girlName])

  const handleCreateCard = useCallback(async () => {
    if (!currentPrediction && !displayPrediction) return
    const pred = currentPrediction ?? displayPrediction
    if (!pred) return
    setCardLoading(true)
    setActiveAgentId(CARD_AGENT_ID)

    const message = `Create a destiny card image for: Boy: ${pred.boyName}, Girl: ${pred.girlName}, Compatibility Score: ${pred.compatibility_score}%, Bond Level: ${pred.emotional_bond?.level ?? 'Unknown'}, Summary: ${pred.summary ?? 'A cosmic connection'}. Make it mystical, futuristic, and dramatic with cosmic colors.`

    const result = await callAIAgent(message, CARD_AGENT_ID)

    if (result.success) {
      const images = result.module_outputs?.artifact_files
      let imageUrl: string | null = null
      if (Array.isArray(images) && images.length > 0) {
        imageUrl = images[0]?.file_url ?? null
      }

      let parsed = result.response?.result
      if (!parsed || typeof parsed === 'string' || (typeof parsed === 'object' && Object.keys(parsed).length === 0)) {
        parsed = parseLLMJson(result.response?.result || result.response?.message || result.raw_response)
      }

      setDestinyCard({
        imageUrl,
        description: parsed?.card_description ?? 'Your destiny card has been created',
        message: parsed?.message ?? 'The stars have aligned'
      })
      setCardModalOpen(true)
    }

    setCardLoading(false)
    setActiveAgentId(null)
  }, [currentPrediction, displayPrediction])

  const handleSendAdvice = useCallback(async () => {
    if (!chatInput.trim() || advisorLoading) return
    const pred = currentPrediction ?? displayPrediction
    if (!pred) return

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: chatInput.trim(),
      timestamp: new Date().toISOString()
    }
    setChatMessages(prev => [...prev, userMsg])
    setChatInput('')
    setAdvisorLoading(true)
    setActiveAgentId(ADVISOR_AGENT_ID)

    const context = `Context: Prediction for ${pred.boyName} and ${pred.girlName}. Score: ${pred.compatibility_score}%. Bond: ${pred.emotional_bond?.level ?? 'Unknown'}. Summary: ${pred.summary ?? ''}. Challenges: ${Array.isArray(pred.challenges) ? pred.challenges.join(', ') : 'None specified'}.`
    const message = `${context}\n\nUser question: ${userMsg.content}`

    const result = await callAIAgent(message, ADVISOR_AGENT_ID)

    if (result.success) {
      let parsed = result.response?.result
      if (!parsed || typeof parsed === 'string' || (typeof parsed === 'object' && Object.keys(parsed).length === 0)) {
        parsed = parseLLMJson(result.response?.result || result.response?.message || result.raw_response)
      }

      const assistantMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: parsed?.advice ?? result.response?.message ?? 'The Oracle is contemplating...',
        tip: parsed?.tip ?? undefined,
        timestamp: new Date().toISOString()
      }
      setChatMessages(prev => [...prev, assistantMsg])
    } else {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'The cosmic channels are disrupted. Please try again.',
        timestamp: new Date().toISOString()
      }
      setChatMessages(prev => [...prev, errorMsg])
    }

    setAdvisorLoading(false)
    setActiveAgentId(null)
  }, [chatInput, advisorLoading, currentPrediction, displayPrediction])

  const handleDownloadCard = useCallback(async () => {
    if (!destinyCard?.imageUrl) return
    try {
      const response = await fetch(destinyCard.imageUrl)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const pred = currentPrediction ?? displayPrediction
      a.download = `destiny-card-${pred?.boyName ?? 'destiny'}-${pred?.girlName ?? 'card'}.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch {
      // silently handle download error
    }
  }, [destinyCard, currentPrediction, displayPrediction])

  const handleShareCard = useCallback(async () => {
    if (!destinyCard?.imageUrl) return
    try {
      await navigator.clipboard.writeText(destinyCard.imageUrl)
      setCopiedFeedback(true)
      setTimeout(() => setCopiedFeedback(false), 2000)
    } catch {
      // silently handle copy error
    }
  }, [destinyCard])

  const navigateToInput = useCallback(() => {
    setView('input')
    setBoyName('')
    setGirlName('')
    setCurrentPrediction(null)
    setAnimatedScore(0)
    setPredictionError(null)
  }, [])

  const loadPrediction = useCallback((pred: PredictionResult) => {
    setCurrentPrediction(pred)
    setAnimatedScore(0)
    setChatMessages([])
    setDestinyCard(null)
    setView('results')
    setTimeout(() => setAnimatedScore(pred.compatibility_score), 300)
  }, [])

  const clearHistory = useCallback(() => {
    setHistory([])
    setClearConfirm(false)
  }, [])

  const filteredHistory = displayHistory.filter(p => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (p.boyName?.toLowerCase() ?? '').includes(q) || (p.girlName?.toLowerCase() ?? '').includes(q)
  })

  const recentHistory = displayHistory.slice(0, 4)

  const activePred = displayPrediction

  // ─── Render ────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-background text-foreground font-serif">
      {/* Loading Overlay */}
      {predictionLoading && <LoadingOverlay />}

      {/* Fixed Header */}
      <header className="fixed top-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <button onClick={navigateToInput} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <GiCrystalBall className="w-6 h-6 text-accent" />
            <span className="text-lg font-semibold tracking-wide">Destiny Oracle</span>
          </button>
          <div className="flex items-center gap-1">
            {/* Sample Data Toggle */}
            <div className="flex items-center gap-2 mr-3">
              <span className="text-xs text-muted-foreground hidden sm:inline">Sample Data</span>
              <button onClick={() => setSampleMode(!sampleMode)} className={`relative w-10 h-5 rounded-full transition-colors duration-200 ${sampleMode ? 'bg-accent' : 'bg-muted'}`}>
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-foreground transition-transform duration-200 ${sampleMode ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>
            <Button variant="ghost" size="sm" onClick={navigateToInput} className={`text-sm gap-1 ${view === 'input' ? 'text-accent border-b-2 border-accent rounded-none' : 'text-muted-foreground'}`}>
              <FiPlus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setView('history')} className={`text-sm gap-1 ${view === 'history' ? 'text-accent border-b-2 border-accent rounded-none' : 'text-muted-foreground'}`}>
              <FiClock className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">History</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-14 min-h-screen">
        {/* ═══ VIEW: INPUT ═══ */}
        {view === 'input' && (
          <div className="flex flex-col items-center justify-center min-h-[calc(100vh-3.5rem)] px-4 py-12">
            {/* Hero */}
            <div className="text-center mb-10 animate-fade-in-up">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-accent/10 border border-accent/20 mb-6 animate-float">
                <GiCrystalBall className="w-10 h-10 text-accent" />
              </div>
              <h1 className="text-4xl md:text-5xl font-bold font-serif tracking-tight mb-3">Destiny Oracle</h1>
              <p className="text-muted-foreground text-lg max-w-md mx-auto">Decode the cosmic patterns woven between two souls through the ancient art of name divination</p>
            </div>

            {/* Input Card */}
            <Card className="w-full max-w-lg bg-card border-border shadow-xl shadow-black/20 animate-fade-in-up delay-200">
              <CardHeader className="text-center pb-4">
                <CardTitle className="text-xl font-serif flex items-center justify-center gap-2">
                  <HiSparkles className="w-5 h-5 text-accent" />
                  Enter Your Names
                </CardTitle>
                <CardDescription className="text-muted-foreground">The Oracle will read the destiny encoded in your names</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <label className="text-sm text-muted-foreground flex items-center gap-1.5">
                    <FiUser className="w-3.5 h-3.5" />
                    His Name
                  </label>
                  <Input placeholder="Enter his name..." value={boyName} onChange={(e) => setBoyName(e.target.value)} className="bg-secondary/50 border-border focus-visible:ring-accent h-11 text-base" onKeyDown={(e) => { if (e.key === 'Enter') { const nextInput = e.currentTarget.parentElement?.nextElementSibling?.querySelector('input'); if (nextInput) (nextInput as HTMLInputElement).focus() }}} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm text-muted-foreground flex items-center gap-1.5">
                    <FiHeart className="w-3.5 h-3.5" />
                    Her Name
                  </label>
                  <Input placeholder="Enter her name..." value={girlName} onChange={(e) => setGirlName(e.target.value)} className="bg-secondary/50 border-border focus-visible:ring-accent h-11 text-base" onKeyDown={(e) => { if (e.key === 'Enter') handleRevealDestiny() }} />
                </div>

                {predictionError && (
                  <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-red-400">
                    <FiAlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <p>{predictionError}</p>
                  </div>
                )}

                <Button onClick={handleRevealDestiny} disabled={!boyName.trim() || !girlName.trim() || predictionLoading} className="w-full h-12 bg-accent hover:bg-accent/90 text-accent-foreground font-semibold text-base shadow-lg shadow-accent/20 transition-all duration-300 hover:shadow-xl hover:shadow-accent/30">
                  <RiMagicLine className="w-5 h-5 mr-2" />
                  Reveal Destiny
                </Button>
              </CardContent>
            </Card>

            {/* Recent Predictions */}
            {recentHistory.length > 0 && (
              <div className="w-full max-w-2xl mt-12 animate-fade-in-up delay-300">
                <h3 className="text-sm uppercase tracking-[0.15em] text-muted-foreground mb-4 text-center">Recent Readings</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {recentHistory.map((pred) => (
                    <button key={pred.id} onClick={() => loadPrediction(pred)} className="text-left p-3 rounded-lg bg-card border border-border hover:border-accent/40 transition-all duration-200 group">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-foreground group-hover:text-accent transition-colors">{pred.boyName} & {pred.girlName}</span>
                        <ScoreBadge score={pred.compatibility_score} />
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-1">{pred.summary ?? 'Prediction recorded'}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Empty state when no history and no sample */}
            {recentHistory.length === 0 && (
              <div className="mt-12 text-center animate-fade-in-up delay-300">
                <BsStars className="w-6 h-6 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No destinies revealed yet. Enter two names above to begin.</p>
              </div>
            )}
          </div>
        )}

        {/* ═══ VIEW: RESULTS ═══ */}
        {view === 'results' && activePred && (
          <ScrollArea className="h-[calc(100vh-3.5rem)]">
            <div className="max-w-5xl mx-auto px-4 py-8 pb-24">
              {/* Back button */}
              <button onClick={navigateToInput} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-accent transition-colors mb-6">
                <FiArrowLeft className="w-4 h-4" />
                New Prediction
              </button>

              {/* Names & Score Section */}
              <div className="text-center mb-10 animate-fade-in-up">
                <div className="flex items-center justify-center gap-4 md:gap-8 mb-6">
                  <div className="text-right flex-1">
                    <p className="text-2xl md:text-3xl font-bold font-serif text-foreground">{activePred.boyName}</p>
                    <p className="text-xs uppercase tracking-[0.15em] text-muted-foreground mt-1">His Destiny</p>
                  </div>
                  <ScoreGauge score={activePred.compatibility_score} animated={sampleMode && !currentPrediction ? activePred.compatibility_score : animatedScore} />
                  <div className="text-left flex-1">
                    <p className="text-2xl md:text-3xl font-bold font-serif text-foreground">{activePred.girlName}</p>
                    <p className="text-xs uppercase tracking-[0.15em] text-muted-foreground mt-1">Her Destiny</p>
                  </div>
                </div>
              </div>

              {/* Summary Card */}
              <Card className="bg-card border-border mb-6 animate-fade-in-up delay-100">
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <GiMagicSwirl className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
                    <div>
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-accent mb-2">Oracle Summary</h3>
                      {renderMarkdown(activePred.summary)}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Two Column Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {/* Left Column */}
                <div className="space-y-6">
                  {/* Emotional Bond */}
                  <Card className="bg-card border-border animate-fade-in-up delay-200">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm uppercase tracking-wider flex items-center gap-2">
                          <GiHeartInside className="w-4 h-4 text-accent" />
                          Emotional Bond
                        </CardTitle>
                        <BondBadge level={activePred.emotional_bond?.level ?? 'Unknown'} />
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      {renderMarkdown(activePred.emotional_bond?.description ?? '')}
                    </CardContent>
                  </Card>

                  {/* Boy's Nature */}
                  <Card className="bg-card border-border animate-fade-in-up delay-300">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm uppercase tracking-wider flex items-center gap-2">
                        <FiUser className="w-4 h-4 text-accent" />
                        {activePred.boyName}&apos;s Nature
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0 space-y-4">
                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <BsShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Trustworthiness</span>
                        </div>
                        <p className="text-sm leading-relaxed">{activePred.boys_nature?.trustworthiness ?? 'Not analyzed'}</p>
                      </div>
                      <Separator className="bg-border" />
                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <FiHeart className="w-3.5 h-3.5 text-rose-400" />
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Emotional Support</span>
                        </div>
                        <p className="text-sm leading-relaxed">{activePred.boys_nature?.emotional_support ?? 'Not analyzed'}</p>
                      </div>
                      <Separator className="bg-border" />
                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <FiStar className="w-3.5 h-3.5 text-amber-400" />
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Intentions</span>
                        </div>
                        <p className="text-sm leading-relaxed">{activePred.boys_nature?.intentions ?? 'Not analyzed'}</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Right Column */}
                <div className="space-y-6">
                  {/* Future Prediction */}
                  <Card className="bg-card border-border animate-fade-in-up delay-200">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm uppercase tracking-wider flex items-center gap-2">
                        <BsStars className="w-4 h-4 text-accent" />
                        Future Prediction
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      {renderMarkdown(activePred.future_prediction ?? '')}
                    </CardContent>
                  </Card>

                  {/* Challenges */}
                  <Card className="bg-card border-border border-l-2 border-l-amber-600/50 animate-fade-in-up delay-300">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm uppercase tracking-wider flex items-center gap-2">
                        <FiAlertTriangle className="w-4 h-4 text-amber-500" />
                        Challenges
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      {Array.isArray(activePred.challenges) && activePred.challenges.length > 0 ? (
                        <ul className="space-y-2">
                          {activePred.challenges.map((challenge, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm">
                              <BsLightning className="w-3 h-3 text-amber-500 mt-1 flex-shrink-0" />
                              <span>{challenge}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-muted-foreground">No significant challenges foreseen</p>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Emotional Investment */}
              <Card className="bg-card border-border mb-6 animate-fade-in-up delay-400">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm uppercase tracking-wider flex items-center gap-2">
                    <FiHeart className="w-4 h-4 text-accent" />
                    Emotional Investment
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-2 h-2 rounded-full bg-blue-400" />
                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">His Investment</span>
                      </div>
                      <p className="text-sm leading-relaxed">{activePred.emotional_investment?.his_investment ?? 'Not analyzed'}</p>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-2 h-2 rounded-full bg-rose-400" />
                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Her Investment</span>
                      </div>
                      <p className="text-sm leading-relaxed">{activePred.emotional_investment?.her_investment ?? 'Not analyzed'}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Timeline */}
              {Array.isArray(activePred.timeline) && activePred.timeline.length > 0 && (
                <Card className="bg-card border-border mb-8 animate-fade-in-up delay-500">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm uppercase tracking-wider flex items-center gap-2">
                      <FiClock className="w-4 h-4 text-accent" />
                      Relationship Timeline
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <TimelineSection timeline={activePred.timeline} />
                  </CardContent>
                </Card>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 justify-center animate-fade-in-up delay-500">
                <Button onClick={handleCreateCard} disabled={cardLoading} className="bg-accent hover:bg-accent/90 text-accent-foreground shadow-lg shadow-accent/20 gap-2">
                  {cardLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-accent-foreground/30 border-t-accent-foreground rounded-full animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <HiSparkles className="w-4 h-4" />
                      Create Destiny Card
                    </>
                  )}
                </Button>
                <Button onClick={() => setChatOpen(true)} variant="outline" className="border-accent/30 text-accent hover:bg-accent/10 gap-2">
                  <FiMessageCircle className="w-4 h-4" />
                  Ask the Oracle
                </Button>
                <Button onClick={navigateToInput} variant="ghost" className="text-muted-foreground hover:text-foreground gap-2">
                  <FiPlus className="w-4 h-4" />
                  New Prediction
                </Button>
              </div>
            </div>
          </ScrollArea>
        )}

        {/* ═══ VIEW: HISTORY ═══ */}
        {view === 'history' && (
          <div className="max-w-5xl mx-auto px-4 py-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold font-serif">Reading History</h2>
                <p className="text-sm text-muted-foreground mt-1">{filteredHistory.length} {filteredHistory.length === 1 ? 'reading' : 'readings'} recorded</p>
              </div>
              {displayHistory.length > 0 && !sampleMode && (
                <div>
                  {clearConfirm ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">Clear all?</span>
                      <Button size="sm" variant="destructive" onClick={clearHistory} className="h-7 text-xs">Yes</Button>
                      <Button size="sm" variant="ghost" onClick={() => setClearConfirm(false)} className="h-7 text-xs">No</Button>
                    </div>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => setClearConfirm(true)} className="text-muted-foreground hover:text-destructive gap-1">
                      <FiTrash2 className="w-3.5 h-3.5" />
                      Clear
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Search Bar */}
            <div className="relative mb-6">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search by name..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10 bg-card border-border focus-visible:ring-accent" />
            </div>

            {/* History Grid */}
            {filteredHistory.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredHistory.map((pred, index) => (
                  <Card key={pred.id ?? index} className="bg-card border-border hover:border-accent/40 transition-all duration-200 cursor-pointer group" onClick={() => loadPrediction(pred)}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <GiCrystalBall className="w-4 h-4 text-accent opacity-60 group-hover:opacity-100 transition-opacity" />
                          <span className="text-sm font-semibold text-foreground">{pred.boyName} & {pred.girlName}</span>
                        </div>
                        <ScoreBadge score={pred.compatibility_score} />
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{pred.summary ?? 'Prediction recorded'}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-muted-foreground/60">
                          {pred.timestamp ? new Date(pred.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''}
                        </span>
                        <FiChevronRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-accent transition-colors" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <GiCrystalBall className="w-12 h-12 text-muted-foreground/20 mb-4" />
                <p className="text-muted-foreground font-serif text-lg">No destinies revealed yet</p>
                <p className="text-sm text-muted-foreground/60 mt-1 mb-4">Start your first prediction to see readings here</p>
                <Button onClick={navigateToInput} variant="outline" className="border-accent/30 text-accent hover:bg-accent/10 gap-2">
                  <FiPlus className="w-4 h-4" />
                  New Prediction
                </Button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ═══ ADVICE CHAT SHEET ═══ */}
      <Sheet open={chatOpen} onOpenChange={setChatOpen}>
        <SheetContent className="w-full sm:max-w-md bg-card border-l border-border p-0 flex flex-col">
          <SheetHeader className="px-4 py-3 border-b border-border flex-shrink-0">
            <SheetTitle className="flex items-center gap-2 text-base font-serif">
              <GiCrystalBall className="w-5 h-5 text-accent" />
              Oracle Advisor
            </SheetTitle>
          </SheetHeader>

          {/* Chat Messages */}
          <ScrollArea className="flex-1 px-4 py-4">
            <div className="space-y-4">
              {/* Welcome message */}
              {chatMessages.length === 0 && (
                <div className="text-center py-8">
                  <GiMagicSwirl className="w-8 h-8 text-accent/40 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground font-serif">Ask the Oracle for deeper insight</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">about {activePred?.boyName ?? 'the'} & {activePred?.girlName ?? 'reading'}</p>
                  <div className="mt-4 space-y-2">
                    {['What can they do to strengthen their bond?', 'What are the red flags to watch for?', 'How compatible are they long-term?'].map((q, i) => (
                      <button key={i} onClick={() => { setChatInput(q) }} className="block w-full text-left text-xs p-2.5 rounded-lg bg-secondary/50 border border-border hover:border-accent/30 text-muted-foreground hover:text-foreground transition-all">
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {chatMessages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] ${msg.role === 'user' ? 'bg-accent text-accent-foreground' : 'bg-secondary/70 text-foreground'} rounded-xl px-3.5 py-2.5`}>
                    {msg.role === 'assistant' ? (
                      <div>{renderMarkdown(msg.content)}</div>
                    ) : (
                      <p className="text-sm">{msg.content}</p>
                    )}
                    {msg.tip && (
                      <div className="mt-2 pt-2 border-t border-white/10">
                        <div className="flex items-center gap-1 mb-0.5">
                          <BsLightning className="w-3 h-3 text-amber-400" />
                          <span className="text-[10px] uppercase tracking-wider font-semibold text-amber-400">Tip</span>
                        </div>
                        <p className="text-xs opacity-90">{msg.tip}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {advisorLoading && (
                <div className="flex justify-start">
                  <div className="bg-secondary/70 rounded-xl px-4 py-3 space-y-2">
                    <Skeleton className="h-3 w-48" />
                    <Skeleton className="h-3 w-36" />
                    <Skeleton className="h-3 w-40" />
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
          </ScrollArea>

          {/* Chat Input */}
          <div className="flex-shrink-0 p-4 border-t border-border">
            <div className="flex gap-2">
              <Input placeholder="Ask the Oracle..." value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendAdvice() }}} className="bg-secondary/50 border-border focus-visible:ring-accent text-sm" disabled={advisorLoading} />
              <Button onClick={handleSendAdvice} disabled={!chatInput.trim() || advisorLoading} size="icon" className="bg-accent hover:bg-accent/90 text-accent-foreground flex-shrink-0">
                <FiSend className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* ═══ DESTINY CARD MODAL ═══ */}
      <Dialog open={cardModalOpen} onOpenChange={setCardModalOpen}>
        <DialogContent className="bg-card border-border max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-serif">
              <HiSparkles className="w-5 h-5 text-accent" />
              Destiny Card
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {destinyCard?.imageUrl ? (
              <div className="rounded-lg overflow-hidden border border-border bg-secondary/30">
                <img src={destinyCard.imageUrl} alt="Destiny Card" className="w-full h-auto object-contain" />
              </div>
            ) : (
              <div className="rounded-lg border border-border bg-secondary/30 p-8 text-center">
                <GiCrystalBall className="w-12 h-12 text-accent/40 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">Card generated without image</p>
              </div>
            )}

            {destinyCard?.description && (
              <div>
                <h4 className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Description</h4>
                <p className="text-sm">{destinyCard.description}</p>
              </div>
            )}
            {destinyCard?.message && (
              <div>
                <h4 className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Message</h4>
                <p className="text-sm italic text-accent">{destinyCard.message}</p>
              </div>
            )}

            <div className="flex gap-2">
              {destinyCard?.imageUrl && (
                <>
                  <Button onClick={handleDownloadCard} variant="outline" className="flex-1 gap-2 border-accent/30 text-accent hover:bg-accent/10">
                    <FiDownload className="w-4 h-4" />
                    Download
                  </Button>
                  <Button onClick={handleShareCard} variant="outline" className="flex-1 gap-2 border-accent/30 text-accent hover:bg-accent/10">
                    <FiShare2 className="w-4 h-4" />
                    {copiedFeedback ? 'Copied!' : 'Share Link'}
                  </Button>
                </>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ═══ AGENT STATUS ═══ */}
      <div className="fixed bottom-4 right-4 z-30">
        <Card className="bg-card/95 backdrop-blur-sm border-border shadow-xl w-56">
          <CardContent className="p-3">
            <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground mb-2">Agents</p>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full ${activeAgentId === PREDICTION_AGENT_ID ? 'bg-accent animate-pulse' : 'bg-muted-foreground/30'}`} />
                <span className="text-[11px] text-muted-foreground">Prediction Oracle</span>
              </div>
              <div className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full ${activeAgentId === CARD_AGENT_ID ? 'bg-accent animate-pulse' : 'bg-muted-foreground/30'}`} />
                <span className="text-[11px] text-muted-foreground">Card Generator</span>
              </div>
              <div className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full ${activeAgentId === ADVISOR_AGENT_ID ? 'bg-accent animate-pulse' : 'bg-muted-foreground/30'}`} />
                <span className="text-[11px] text-muted-foreground">Destiny Advisor</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
