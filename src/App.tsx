import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  Camera, 
  MessageSquare, 
  Zap, 
  Heart, 
  Brain, 
  Users, 
  Target,
  Moon,
  Sun,
  Plus,
  TrendingUp,
  TrendingDown,
  DollarSign,
  CheckCircle2,
  XCircle,
  Send,
  Loader2,
  Book,
  Sparkles,
  Apple,
  Coffee,
  Briefcase,
  HandHelping,
  ChevronRight,
  Calendar,
  ExternalLink,
  RefreshCw,
  Activity,
  PieChart as PieChartIcon,
  BarChart3,
  FileText
} from 'lucide-react';
import { HabitTask, FinanceEntry, CRMLead, DailyMetrics, Message, GlobalStats } from './types';
import { GoogleGenAI } from "@google/genai";
import { 
  Radar, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell
} from 'recharts';

// --- Constants ---
const SPREADSHEET_URL = "https://docs.google.com/spreadsheets/d/1i9yI4HBAYm44K_kUnNhLFOOCbz9cV_-4-I98tpsinUU/edit?usp=sharing";

const CATEGORIES = [
  { id: 'PRO', name: 'Carreira / Vendas', icon: Briefcase, color: '#0F9D58', macro: 'PROFISSIONAL' },
  { id: 'FIN', name: 'Financeiro', icon: DollarSign, color: '#0F9D58', macro: 'PROFISSIONAL' },
  { id: 'CON', name: 'Contribuição Social', icon: HandHelping, color: '#0F9D58', macro: 'PROFISSIONAL' },
  { id: 'EMO', name: 'Emocional / Terapia', icon: Brain, color: '#4285F4', macro: 'QUALIDADE' },
  { id: 'INT', name: 'Intelecto / Estudos', icon: Book, color: '#4285F4', macro: 'QUALIDADE' },
  { id: 'ESP', name: 'Espiritualidade / Rituais', icon: Sparkles, color: '#4285F4', macro: 'QUALIDADE' },
  { id: 'FAM', name: 'Família / Liam', icon: Users, color: '#FF007F', macro: 'VÍNCULOS' },
  { id: 'REL', name: 'Amorosa / Gabi', icon: Heart, color: '#FF007F', macro: 'VÍNCULOS' },
  { id: 'SOC', name: 'Social', icon: Coffee, color: '#FF007F', macro: 'VÍNCULOS' },
  { id: 'FIS', name: 'Fisiologia / Treino', icon: Activity, color: '#E5FF00', macro: 'VIDA PESSOAL' },
  { id: 'HAB', name: 'Nutrição', icon: Apple, color: '#E5FF00', macro: 'VIDA PESSOAL' },
  { id: 'SON', name: 'Sono', icon: Moon, color: '#E5FF00', macro: 'VIDA PESSOAL' },
];

// --- Components ---

const HUDMetric = ({ label, value, subValue }: { label: string, value: string | number, subValue?: string }) => (
  <div className="cyber-card p-3 flex flex-col items-center justify-center border-white/10">
    <span className="hud-text text-[8px] opacity-50 mb-1">{label}</span>
    <span className="text-sm font-bold font-mono">{value}</span>
    {subValue && <span className="hud-text text-[8px] opacity-30 mt-1">{subValue}</span>}
  </div>
);

const CategoryCard = ({ category, progress, onClick }: { category: any, progress: number, onClick: () => void, key?: string }) => (
  <button 
    onClick={onClick}
    className="cyber-card p-4 flex flex-col items-center justify-center gap-2 active:scale-95 transition-all border-white/5 hover:bg-white/5 group"
  >
    <category.icon className="w-6 h-6 group-hover:scale-110 transition-transform" style={{ color: category.color }} />
    <span className="hud-text text-[8px] text-center leading-tight opacity-70">{category.name}</span>
    <div className="w-full bg-white/10 h-1 rounded-full mt-1 overflow-hidden">
      <div className="h-full opacity-50" style={{ width: `${progress}%`, backgroundColor: category.color }} />
    </div>
  </button>
);

// --- Screens ---

const CircularProgress = ({ value, size = 40, strokeWidth = 4, color = "#00E5FF" }: { value: number, size?: number, strokeWidth?: number, color?: string }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="rotate-[-90deg]">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="transparent"
          className="text-white/5"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-[8px] font-mono font-bold">
        {Math.round(value)}%
      </div>
    </div>
  );
};

const Dashboard = ({ habits, stats, finances, leads, isBlacklight, onToggle, onSelectHabit, syncSpreadsheet }: { habits: HabitTask[], stats: GlobalStats | null, finances: FinanceEntry[], leads: CRMLead[], isBlacklight: boolean, onToggle: (h: HabitTask) => void, onSelectHabit: (h: HabitTask) => void, syncSpreadsheet: () => void }) => {
  const getCategoryProgress = (catId: string) => {
    const catHabits = habits.filter(h => h.id && String(h.id).startsWith(catId));
    if (catHabits.length === 0) return 0;
    return (catHabits.filter(h => h.status === 1).length / catHabits.length) * 100;
  };

  const radarData = CATEGORIES.map(cat => ({
    subject: cat.name.split(' / ')[0],
    A: getCategoryProgress(cat.id),
    fullMark: 100,
    color: cat.color
  }));

  const pieData = CATEGORIES.map(cat => ({
    name: cat.name.split(' / ')[0],
    value: getCategoryProgress(cat.id),
    color: cat.color
  })).filter(d => d.value > 0);

  const totalIncome = finances.filter(f => f.type === 'income').reduce((acc, curr) => acc + curr.amount, 0);
  const totalExpense = finances.filter(f => f.type === 'expense').reduce((acc, curr) => acc + curr.amount, 0);
  const totalLeadsValue = leads.reduce((acc, curr) => acc + curr.expected_value, 0);

  const financeChartData = [
    { name: 'Entradas', value: totalIncome, fill: '#0F9D58' },
    { name: 'Saídas', value: totalExpense, fill: '#DB4437' },
  ];

  return (
    <div className="p-4 pb-24 space-y-6">
      {/* HUD Header */}
      <div className="grid grid-cols-4 gap-2">
        <HUDMetric label="ANO" value={stats?.year || 2026} />
        <HUDMetric label="MÊS" value={stats?.month || 'FEV'} />
        <HUDMetric label="STREAK" value={stats?.streak || '0M'} />
        <HUDMetric label="RITMO" value={`${stats?.overall_ritmo || 0}%`} subValue="META: 80%" />
      </div>

      {/* Main Command Center Widget */}
      <div className="grid grid-cols-1 gap-4">
        <div className="cyber-card p-4 border-neon-purple/30 flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <span className="hud-text text-[10px] opacity-50">PROTOCOLO ATUAL</span>
              <h2 className="text-xl font-bold text-neon-cyan leading-tight">{stats?.protocol || 'Construção de Base'}</h2>
            </div>
            <button 
              onClick={syncSpreadsheet}
              className="p-2 rounded-lg bg-neon-purple/10 border border-neon-purple/30 text-neon-purple hover:bg-neon-purple/20 transition-colors flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span className="hud-text text-[8px]">SYNC</span>
            </button>
          </div>
          <div className="mt-4 flex justify-between items-end">
            <div>
              <span className="hud-text text-[8px] opacity-40">ESTADO DO SISTEMA</span>
              <p className="text-xs font-mono text-neon-green">OPERACIONAL // NOMINAL</p>
            </div>
            <a href={SPREADSHEET_URL} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-white/5 border border-white/10 text-neon-gold hover:bg-neon-gold/10 transition-colors">
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Stacked Charts */}
        <div className="space-y-4">
          <div className="cyber-card p-4 border-neon-purple/30 h-[300px]">
            <h3 className="hud-text text-[10px] opacity-50 mb-4 uppercase tracking-widest">Equilíbrio de Vida (Radar)</h3>
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                <PolarGrid stroke="#ffffff10" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#ffffff30', fontSize: 10 }} />
                <Radar name="LifeOS" dataKey="A" stroke="#B026FF" fill="#B026FF" fillOpacity={0.2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="cyber-card p-4 border-neon-cyan/30 h-[300px]">
            <h3 className="hud-text text-[10px] opacity-50 mb-4 uppercase tracking-widest">Distribuição de Áreas (Pie)</h3>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#151619', border: '1px solid #ffffff10', fontSize: '10px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="cyber-card p-4 border-neon-green/30 h-[300px]">
            <h3 className="hud-text text-[10px] opacity-50 mb-4 uppercase tracking-widest">Fluxo de Caixa (Financeiro)</h3>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={financeChartData}>
                <XAxis dataKey="name" stroke="#ffffff30" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: '#161616', border: '1px solid #ffffff10', fontSize: '10px' }} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {financeChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Habits Progress List */}
      <div className="space-y-4">
        <h3 className="hud-text text-xs opacity-50 flex items-center gap-2">
          <Target className="w-3 h-3 text-neon-cyan" />
          PROGRESSO DE HÁBITOS (Q1)
        </h3>
        <div className="space-y-6">
          {CATEGORIES.map(cat => {
            const catHabits = habits.filter(h => h.id && String(h.id).startsWith(cat.id));
            if (catHabits.length === 0) return null;
            return (
              <div key={cat.id} className="space-y-2">
                <div className="flex items-center gap-2 px-1">
                  <div className="w-1 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                  <span className="hud-text text-[8px] opacity-60 uppercase tracking-widest">{cat.name}</span>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {catHabits.map(h => (
                    <div 
                      key={h.id} 
                      onClick={() => onSelectHabit(h)}
                      className="cyber-card p-3 flex justify-between items-center border-white/5 cursor-pointer hover:bg-white/5 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <CircularProgress value={h.status === 1 ? 100 : 0} color={cat.color} size={28} strokeWidth={3} />
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider">{h.name}</p>
                          <div className="flex gap-2 mt-0.5">
                            <span className="text-[8px] opacity-40">MÊS: {h.status === 1 ? '100%' : '0%'}</span>
                            <span className="text-[8px] opacity-40">Q1: {h.status === 1 ? '85%' : '12%'}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`text-[8px] font-mono ${h.status === 1 ? 'text-neon-green' : 'text-neon-gold'}`}>
                          {h.status === 1 ? 'ACTIVE' : 'PENDING'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bento Grid Widgets */}
      <div className="grid grid-cols-2 gap-4">
        <div className="cyber-card p-4 border-neon-green/20">
          <div className="flex items-center gap-2 mb-2">
            <DollarSign className="w-4 h-4 text-neon-green" />
            <span className="hud-text text-[10px] opacity-50">FINANCEIRO</span>
          </div>
          <p className="text-lg font-bold text-neon-green">R$ {(totalIncome - totalExpense).toFixed(2)}</p>
          <div className="flex justify-between mt-2 text-[8px] opacity-40">
            <span>IN: {totalIncome}</span>
            <span>OUT: {totalExpense}</span>
          </div>
        </div>

        <div className="cyber-card p-4 border-neon-gold/20">
          <div className="flex items-center gap-2 mb-2">
            <Briefcase className="w-4 h-4 text-neon-gold" />
            <span className="hud-text text-[10px] opacity-50">CRM PIPELINE</span>
          </div>
          <p className="text-lg font-bold text-neon-gold">R$ {totalLeadsValue.toFixed(2)}</p>
          <p className="text-[8px] opacity-40 mt-2">{leads.length} LEADS ATIVOS</p>
        </div>
      </div>
    </div>
  );
};

const HabitDetail = ({ habit, onBack, onToggle }: { habit: HabitTask, onBack: () => void, onToggle: (h: HabitTask) => void }) => {
  return (
    <div className="p-4 pb-24 space-y-6">
      <button onClick={onBack} className="flex items-center gap-2 text-neon-cyan hud-text text-xs mb-4">
        <ChevronRight className="w-4 h-4 rotate-180" /> VOLTAR
      </button>

      <div className="cyber-card p-6 border-neon-cyan/50">
        <div className="flex justify-between items-start mb-4">
          <div>
            <span className="hud-text text-[10px] opacity-40">{habit.subarea}</span>
            <h1 className="text-2xl font-bold text-neon-cyan leading-tight">{habit.name}</h1>
            <span className="text-[10px] font-mono opacity-50">ID: {habit.id}</span>
          </div>
          <button 
            onClick={() => onToggle(habit)}
            className={`w-12 h-12 rounded-full border flex items-center justify-center transition-all ${habit.status === 1 ? 'bg-neon-green/20 border-neon-green text-neon-green shadow-[0_0_15px_rgba(46,204,113,0.4)]' : 'bg-white/5 border-white/10 text-white/40'}`}
          >
            <CheckCircle2 className="w-6 h-6" />
          </button>
        </div>

        <div className="space-y-6">
          <section>
            <h3 className="hud-text text-xs text-neon-cyan mb-2 opacity-60">CONTEXTO</h3>
            <p className="text-sm leading-relaxed opacity-80">{habit.context || 'Não definido.'}</p>
          </section>

          <section>
            <h3 className="hud-text text-xs text-neon-cyan mb-2 opacity-60">MÉTRICAS & INDICADORES</h3>
            <div className="p-3 bg-neon-cyan/5 border border-neon-cyan/20 rounded-lg">
              <p className="text-sm font-mono text-neon-cyan">{habit.metrics || 'Não definidas.'}</p>
            </div>
          </section>

          <section>
            <h3 className="hud-text text-xs text-neon-cyan mb-2 opacity-60">META SMART</h3>
            <p className="text-sm leading-relaxed opacity-80">{habit.smart_meta || 'Não definida.'}</p>
          </section>

          <section>
            <h3 className="hud-text text-xs text-neon-cyan mb-2 opacity-60">PLANO DE AÇÃO TÁTICO</h3>
            <div className="space-y-2">
              {habit.tactical_plan?.split('\n').map((step, i) => (
                <div key={i} className="flex gap-3 items-start p-3 bg-white/5 rounded-lg border border-white/5">
                  <span className="text-neon-cyan font-mono text-xs">{i + 1}.</span>
                  <p className="text-xs opacity-80">{step}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

const TasksScreen = ({ habits, onToggle, onSelectHabit }: { habits: HabitTask[], onToggle: (h: HabitTask) => void, onSelectHabit: (h: HabitTask) => void }) => {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const getCategoryProgress = (catId: string) => {
    const catHabits = habits.filter(h => h.id && String(h.id).startsWith(catId));
    if (catHabits.length === 0) return 0;
    return (catHabits.filter(h => h.status === 1).length / catHabits.length) * 100;
  };

  const filteredHabits = selectedCategory 
    ? habits.filter(h => h.id && String(h.id).startsWith(selectedCategory))
    : [];

  return (
    <div className="p-4 pb-24 space-y-6">
      <h1 className="hud-text text-xl border-b-2 border-neon-cyan pb-1 inline-block text-neon-cyan">Protocolo de Hábitos</h1>
      
      <div className="grid grid-cols-3 gap-3">
        {CATEGORIES.map(cat => (
          <CategoryCard 
            key={cat.id} 
            category={cat} 
            progress={getCategoryProgress(cat.id)} 
            onClick={() => setSelectedCategory(selectedCategory === cat.id ? null : cat.id)}
          />
        ))}
      </div>

      <AnimatePresence>
        {selectedCategory && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="space-y-3">
            <div className="flex justify-between items-center mb-2">
              <h3 className="hud-text text-xs text-neon-cyan">{CATEGORIES.find(c => c.id === selectedCategory)?.name}</h3>
              <button onClick={() => setSelectedCategory(null)} className="text-[10px] opacity-50">Fechar</button>
            </div>
            {filteredHabits.map(h => (
              <div key={h.id} className={`cyber-card p-4 flex justify-between items-center cursor-pointer transition-all ${h.status === 1 ? 'border-neon-green/50 bg-neon-green/5' : 'border-white/5'}`}>
                <div className="flex items-center gap-3 flex-1" onClick={() => onSelectHabit(h)}>
                  {h.status === 1 ? <CheckCircle2 className="w-5 h-5 text-neon-green" /> : <div className="w-5 h-5 rounded-full border border-white/20" />}
                  <div>
                    <p className="text-sm font-medium">{h.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="hud-text text-[8px] opacity-40">{h.frequency}</span>
                      {h.metrics && (
                        <>
                          <span className="text-[8px] opacity-20">|</span>
                          <span className="text-[8px] text-neon-cyan opacity-60 font-mono">{h.metrics}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <button onClick={() => onToggle(h)} className="p-2 opacity-20 hover:opacity-100 transition-opacity">
                   <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ReportsScreen = ({ habits, finances, reportData }: { habits: HabitTask[], finances: FinanceEntry[], reportData: any[] }) => {
  const habitCompletion = habits.length > 0 ? (habits.filter(h => h.status === 1).length / habits.length) * 100 : 0;

  return (
    <div className="p-4 pb-24 space-y-6">
      <h1 className="hud-text text-xl border-b-2 border-neon-purple pb-1 inline-block text-neon-purple">Relatório Consolidado</h1>
      
      <div className="grid grid-cols-1 gap-4">
        <div className="cyber-card p-6 border-neon-cyan/30">
          <h3 className="hud-text text-xs opacity-50 mb-4">PERFORMANCE DE HÁBITOS</h3>
          <div className="flex items-center gap-6">
            <CircularProgress value={habitCompletion} size={80} strokeWidth={8} color="#4285F4" />
            <div>
              <p className="text-2xl font-bold text-neon-cyan">{Math.round(habitCompletion)}%</p>
              <p className="text-[10px] opacity-40 uppercase">Taxa de Execução Diária</p>
            </div>
          </div>
        </div>

        <div className="cyber-card p-6 border-neon-purple/30">
          <h3 className="hud-text text-xs opacity-50 mb-4">DADOS DA PLANILHA (RELATÓRIO)</h3>
          <div className="space-y-3">
            {reportData.length > 0 ? (
              reportData.slice(1, 6).map((row, i) => (
                <div key={i} className="p-3 bg-white/5 rounded-lg border border-white/5 flex justify-between items-center">
                  <span className="text-[10px] opacity-60 uppercase">{row[0] || 'Métrica'}</span>
                  <span className="text-xs font-bold text-neon-cyan">{row[1] || '---'}</span>
                </div>
              ))
            ) : (
              <p className="text-[10px] opacity-40 text-center py-4 italic">Clique em SYNC no Dashboard para carregar dados.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const FinanceScreen = ({ finances }: { finances: FinanceEntry[] }) => {
  const totalIncome = finances.filter(f => f.type === 'income').reduce((acc, curr) => acc + curr.amount, 0);
  const totalExpense = finances.filter(f => f.type === 'expense').reduce((acc, curr) => acc + curr.amount, 0);
  const netBalance = totalIncome - totalExpense;

  return (
    <div className="p-4 pb-24 space-y-6">
      <h1 className="hud-text text-xl border-b-2 border-neon-green pb-1 inline-block text-neon-green">Gestão de Recursos</h1>
      
      <div className="cyber-card p-6 border-neon-green/30">
        <h3 className="hud-text text-xs opacity-50 mb-4">RESUMO FINANCEIRO</h3>
        <div className="space-y-4">
          <div className="flex justify-between items-end">
            <div>
              <p className="text-[10px] opacity-40 uppercase">Saldo Líquido</p>
              <p className={`text-2xl font-bold ${netBalance >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
                R$ {netBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] opacity-40 uppercase">ROI Estimado</p>
              <p className="text-lg font-bold text-neon-gold">12.5%</p>
            </div>
          </div>
          <div className="h-2 bg-white/5 rounded-full overflow-hidden">
            <div 
              className="h-full bg-neon-green transition-all duration-1000" 
              style={{ width: `${Math.min(100, (totalIncome / (totalExpense || 1)) * 50)}%` }} 
            />
          </div>
          <div className="flex justify-between text-[8px] font-mono opacity-40">
            <span>ENTRADAS: R$ {totalIncome.toLocaleString()}</span>
            <span>SAÍDAS: R$ {totalExpense.toLocaleString()}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="cyber-card p-4 border-neon-green/30">
          <span className="hud-text text-[8px] opacity-50">ENTRADAS</span>
          <p className="text-xl font-bold text-neon-green">R$ {totalIncome.toFixed(2)}</p>
        </div>
        <div className="cyber-card p-4 border-neon-red/30">
          <span className="hud-text text-[8px] opacity-50">SAÍDAS</span>
          <p className="text-xl font-bold text-neon-red">R$ {totalExpense.toFixed(2)}</p>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="hud-text text-xs opacity-50">ÚLTIMAS TRANSAÇÕES</h3>
        {finances.map(f => (
          <div key={f.id} className="cyber-card p-3 flex justify-between items-center border-white/5">
            <div>
              <p className="text-sm font-medium">{f.category}</p>
              <span className="text-[10px] opacity-40">{f.date}</span>
            </div>
            <span className={`font-mono font-bold ${f.type === 'income' ? 'text-neon-green' : 'text-neon-red'}`}>
              {f.type === 'income' ? '+' : '-'} R$ {f.amount.toFixed(2)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const CRMScreen = ({ leads }: { leads: CRMLead[] }) => {
  return (
    <div className="p-4 pb-24 space-y-6">
      <h1 className="hud-text text-xl border-b-2 border-neon-gold pb-1 inline-block text-neon-gold">Pipeline Blacklight</h1>
      
      <div className="space-y-4">
        {['Prospecção', 'Qualificação', 'Proposta', 'Fechamento'].map(status => (
          <div key={status} className="space-y-2">
            <h3 className="hud-text text-[10px] opacity-40">{status}</h3>
            {leads.filter(l => l.funnel_status === status).map(l => (
              <div key={l.id} className="cyber-card p-4 border-neon-gold/20">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-sm">{l.name}</h4>
                    <p className="text-[10px] opacity-60">{l.company}</p>
                  </div>
                  <span className="text-xs font-mono text-neon-gold">R$ {l.expected_value.toFixed(2)}</span>
                </div>
                <div className="mt-3 pt-3 border-t border-white/5 flex justify-between items-center">
                  <span className="text-[8px] hud-text opacity-40">NEXT: {l.next_step}</span>
                  <button className="p-1 rounded bg-white/5 hover:bg-white/10 transition-colors">
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
            {leads.filter(l => l.funnel_status === status).length === 0 && (
              <div className="h-12 border border-dashed border-white/5 rounded-xl flex items-center justify-center opacity-20 text-[10px]">VAZIO</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isBlacklight, setIsBlacklight] = useState(false);
  const [habits, setHabits] = useState<HabitTask[]>([]);
  const [stats, setStats] = useState<GlobalStats | null>(null);
  const [metrics, setMetrics] = useState<DailyMetrics | null>(null);
  const [finances, setFinances] = useState<FinanceEntry[]>([]);
  const [leads, setLeads] = useState<CRMLead[]>([]);
  const [selectedHabit, setSelectedHabit] = useState<HabitTask | null>(null);

  const calculateOverallRitmo = () => {
    if (habits.length === 0) return 0;
    const completed = habits.filter(h => h.status === 1).length;
    return Math.round((completed / habits.length) * 100);
  };

  const [reportData, setReportData] = useState<any[]>([]);

  const fetchData = async () => {
    const [habRes, statRes, metRes, finRes, crmRes] = await Promise.all([
      fetch('/api/habits'),
      fetch('/api/global-stats'),
      fetch('/api/metrics'),
      fetch('/api/finances'),
      fetch('/api/crm')
    ]);
    const habitsData = await habRes.json();
    setHabits(habitsData);
    setStats(await statRes.json());
    setMetrics(await metRes.json());
    setFinances(await finRes.json());
    setLeads(await crmRes.json());

    if (selectedHabit) {
      const updated = habitsData.find((h: HabitTask) => h.id === selectedHabit.id);
      if (updated) setSelectedHabit(updated);
    }
  };

  const syncSpreadsheet = async () => {
    try {
      // Fetch Relatório Tab
      const reportUrl = `https://docs.google.com/spreadsheets/d/1i9yI4HBAYm44K_kUnNhLFOOCbz9cV_-4-I98tpsinUU/gviz/tq?tqx=out:csv&sheet=Relatorio`;
      const response = await fetch(reportUrl);
      const csvText = await response.text();
      
      // Simple CSV parse (could use papaparse here)
      const rows = csvText.split('\n').map(row => row.split(',').map(cell => cell.replace(/"/g, '')));
      setReportData(rows);
      
      alert("Sincronização com Planilha concluída!");
      fetchData();
    } catch (error) {
      console.error("Sync error:", error);
      alert("Erro ao sincronizar com a planilha.");
    }
  };

  useEffect(() => {
    fetchData();
    // Seed initial habits from spreadsheet if missing
    const seed = async () => {
      const res = await fetch('/api/habits');
      const existingHabits = await res.json();
      const existingIds = new Set(existingHabits.map((h: any) => h.id));

      const initialTasks = [
        { 
          id: 'EMO_001', category: 'Mental / Emoção', name: 'Meditação', frequency: 'Diária',
          context: 'O "Boot" do sistema cerebral. Treino de atenção plena para reduzir a reatividade e aumentar o foco longo necessário para tarefas de CMO.',
          smart_meta: 'Realizar 10 a 15 minutos de meditação/respiração guiada diariamente ao acordar, atingindo 90% de consistência mensal.',
          metrics: '10-15 min/dia | 90% Consistência',
          tactical_plan: 'Postura de Intenção: Sentar-se com a coluna ereta imediatamente após o ritual de despertar, sinalizando prontidão ao cérebro.\nAncoragem: Utilizar ruído marrom ou meditação focada em visualização de metas do dia.\nTransição: Não tocar em telas por 5 minutos após a prática para preservar o estado de clareza.'
        },
        { 
          id: 'EMO_002', category: 'Mental / Emoção', name: 'Terapia & Escrita', frequency: '3x/semana',
          context: 'Processamento de resíduos emocionais e prevenção de Burnout.',
          smart_meta: 'Comparecer a 100% das sessões de terapia semanais e realizar 3 sessões de Journaling (escrita terapêutica) por semana.',
          metrics: '100% Sessões | 3x Journaling/semana',
          tactical_plan: 'Externalização (Brain Dump): Escrever sem filtros por 5 minutos sempre que houver pico de stress ou antes da terapia.\nPreparação: Revisar as anotações do LifeOS 10 minutos antes da sessão para focar em temas de alto impacto.\nDiretriz Semanal: Extrair uma ação prática da terapia para aplicar na gestão da agência.'
        },
        { 
          id: 'EMO_003', category: 'Mental / Emoção', name: 'Jardinagem (Terra)', frequency: 'Diária',
          context: 'Earthing (Aterramento). Contraponto físico à saturação digital de São Paulo.',
          smart_meta: 'Dedicar 30 minutos à manutenção de plantas e contato com a terra, 2x por semana (Ter/Qui).',
          metrics: '30 min | 2x/semana (Ter/Qui)',
          tactical_plan: 'Ronda Botânica: Inspecionar rega, poda e saúde das plantas como uma meditação ativa.\nContato Físico: Mexer na terra com as mãos descalças, buscando a redução biológica do cortisol.\nZero Digital: Proibido o uso de fones ou telemóvel durante o manejo.'
        },
        { 
          id: 'INT_001', category: 'Intelectual / Estudos', name: 'Leitura Ativa', frequency: 'Diária',
          context: 'Expansão de repertório técnico e cultural.',
          smart_meta: 'Ler 10 a 20 páginas de livros de não-ficção por dia, totalizando 1 livro finalizado e fichado por mês.',
          metrics: '10-20 págs/dia | 1 Livro/mês',
          tactical_plan: 'Regra da Caneta: Sublinhar e anotar insights nas margens (o livro é uma ferramenta, não um objeto sagrado).\nSlot de Foco: Leitura obrigatória antes de dormir ou nos 20 minutos pós-almoço para evitar o scroll infinito.\nFichamento: Transferir 1 "Ideia de Ouro" por capítulo para a base de conhecimento do LifeOS.'
        },
        { 
          id: 'INT_002', category: 'Intelectual / Estudos', name: 'Estudo Técnico', frequency: '3x/semana',
          context: 'Atualização constante em IA, Vídeo e Estratégia de Comunicação.',
          smart_meta: 'Dedicar 3 horas líquidas semanais (Sextas de Manhã) para laboratório prático de novas ferramentas.',
          metrics: '3h líquidas/semana (Sextas)',
          tactical_plan: 'Hands-on: Estudar com o software (Premiere, IA generativa, etc.) aberto. Reproduzir técnicas em tempo real.\nMicro-Portfólio: Gerar um arquivo de teste para cada hora de estudo (ex: um novo preset de cor ou prompt estruturado).\nAplicação: Implementar uma técnica nova em um projeto de cliente em até 7 dias após o estudo.'
        },
        { 
          id: 'INT_003', category: 'Intelectual / Estudos', name: 'Curadoria', frequency: 'Quinzenal',
          context: 'Criação de um repertório visual e estratégico de alto nível para a carreira de CMO/Produção.',
          smart_meta: 'Organizar e categorizar 5 referências de excelência (vídeos, layouts, cases) por semana em uma base de dados estruturada.',
          metrics: '5 referências/semana',
          tactical_plan: 'Captura Diária: Salvar inspirações via mobile no momento em que as encontrar.\nSessão de Triagem (Sexta): Revisar as capturas, adicionando tags (ex: Iluminação, Copy, Transição).\nEstudo de Caso: Analisar 1 das 5 referências profundamente: "Por que isso funciona e como posso adaptar para meu nicho?".'
        },
        { 
          id: 'ESP_001', category: 'Espiritualidade', name: 'Rituais', frequency: 'Diária',
          context: 'Alinhamento com o Ori e blindagem matinal.',
          smart_meta: 'Realizar o ritual de saudação e conexão (água/vela/prece) em 90% das manhãs ao despertar.',
          metrics: '90% das manhãs',
          tactical_plan: 'Preparação: Deixar os elementos prontos na noite anterior para reduzir a fricção.\nIntenção: Beber o primeiro gole de água mentalizando a clareza para as decisões executivas do dia.\nBlindagem: Recitar a diretriz de poder de 2026, focando na prosperidade e proteção da família e do quilombo.'
        },
        { 
          id: 'ESP_002', category: 'Espiritualidade', name: 'Cerimônias', frequency: 'Mensal',
          context: 'Fortalecimento da fé e pertencimento à tradição litúrgica.',
          smart_meta: 'Participar de 1 rito presencial ou cerimônia oficial por mês, conforme o calendário litúrgico.',
          metrics: '1 rito/mês',
          tactical_plan: 'Logística: Consultar o calendário no dia 1 de cada mês e bloquear a agenda com antecedência.\nContribuição: Separar o valor ou elementos da oferenda/doação na semana anterior.\nResguardo: Respeitar o tempo de silêncio e integração pós-cerimônia para preservar o axé recebido.'
        },
        { 
          id: 'ESP_003', category: 'Espiritualidade', name: 'Naturezar', frequency: '2x/semana',
          context: 'Descompressão biológica e limpeza de estática urbana.',
          smart_meta: 'Realizar imersão de 2 horas em ambiente natural (mata/mar/parque) todo final de semana.',
          metrics: '2h imersão/FDS',
          tactical_plan: 'Pé no Chão: Praticar 15 minutos de Earthing (descalço) para equilibrar a carga elétrica do corpo.\nModo Avião: O telemóvel deve ser esquecido; o foco é a percepção sensorial (sons, cheiros, texturas).\nColeta: Se orientado, buscar elementos naturais para banhos de ervas da semana.'
        },
        { 
          id: 'FIS_001', category: 'Fisiologia / Corpo', name: 'Treino de Força', frequency: '3x/semana',
          context: 'Manutenção da estrutura física e regulação hormonal para suportar a carga de trabalho.',
          smart_meta: 'Realizar 4 sessões de musculação por semana (min. 50 min), mantendo a frequência acima de 85% no trimestre.',
          metrics: '4 sessões/semana | 85% Trimestre',
          tactical_plan: 'Fricção Zero: Roupa e ténis prontos ao lado da cama na noite anterior.\nRegistro de Carga: Anotar pesos e repetições no LifeOS para garantir a progressão de força.\nJanela de Oportunidade: Priorizar o horário das 07:00 para garantir que imprevistos profissionais não cancelem o treino.'
        },
        { 
          id: 'FIS_002', category: 'Fisiologia / Corpo', name: 'Protocolo Suplementos', frequency: 'Diária',
          context: 'Otimização bioquímica e suprimento de micronutrientes essenciais.',
          smart_meta: 'Ingerir 100% do stack diário de suplementação (Vitamina D, Magnésio, Creatina, etc.) conforme prescrição.',
          metrics: '100% stack diário',
          tactical_plan: 'Pilha Visual: Organizador de pílulas posicionado ao lado da cafeteira ou na mesa de trabalho.\nAssociação de Hábito: Tomar o stack matinal imediatamente após o Ritual de Espiritualidade (ESP_001).\nReposição: Revisar o stock no dia 25 de cada mês para evitar interrupções no protocolo.'
        },
        { 
          id: 'FIS_003', category: 'Fisiologia / Corpo', name: 'Check-up & Ajuste', frequency: 'Mensal',
          context: 'Monitorização de biomarcadores e ajuste fino da performance.',
          smart_meta: 'Realizar uma bateria de exames laboratoriais e consulta de revisão a cada semestre.',
          metrics: 'Semestral (Exames + Consulta)',
          tactical_plan: 'Dashboard de Saúde: Inserir os resultados dos exames na aba correspondente da planilha para análise de tendências.\nAjuste de Rota: Alterar as metas de treino ou dieta com base nos indicadores (ex: cortisol, glicémia, testosterona).\nConsultas: Agendar o retorno médico assim que sair da consulta atual.'
        },
        { 
          id: 'HAB_001', category: 'Hábitos / Nutrição', name: 'Nutrição Estratégica', frequency: 'Diária',
          context: 'Combustível de alta qualidade baseado em comida real e raízes brasileiras.',
          smart_meta: 'Manter 90% de adesão ao plano alimentar (limpo), permitindo apenas 2 refeições livres por semana.',
          metrics: '90% adesão | 2 refeições livres/semana',
          tactical_plan: 'Alquimia Brasileira: Priorizar proteínas magras e carboidratos complexos (mandioca, batata doce) com temperos naturais.\nAmbiente Controlado: Não comprar ultraprocessados; se não estiver na despensa, o consumo é evitado.\nProteção de Foco: Evitar grandes cargas de hidratos de carbono no almoço para prevenir o "crash" de energia à tarde.'
        },
        { 
          id: 'HAB_002', category: 'Hábitos / Nutrição', name: 'Hidratação Cognitiva', frequency: 'Diária',
          context: 'Manutenção da condutividade neuronal e eliminação de toxinas.',
          smart_meta: 'Ingerir 3 Litros de água diariamente, distribuídos ao longo do dia útil.',
          metrics: '3 Litros/dia',
          tactical_plan: 'Métrica Visual: Utilizar uma garrafa de 1 Litro na mesa. Meta: 1 garrafa até às 11h, 1 até às 15h, 1 até às 19h.\nSinalização: Beber 500ml de água imediatamente ao acordar para reidratar o cérebro pós-sono.'
        },
        { 
          id: 'HAB_003', category: 'Hábitos / Nutrição', name: 'Meal Prep (Organização)', frequency: 'Semanal',
          context: 'Logística antecipada para garantir a execução da dieta sob stress.',
          smart_meta: 'Dedicar 2 horas aos Domingos para o preparo e porcionamento das refeições da semana.',
          metrics: '2h/Domingo',
          tactical_plan: 'Batch Cooking: Cozinhar proteínas e hidratos em grandes quantidades.\nMise en place: Deixar vegetais lavados e cortados para montagem rápida.\nCongelamento: Garantir 2 "marmitas de emergência" para dias de reuniões imprevistas.'
        },
        { 
          id: 'SON_001', category: 'Sono', name: 'Higiene do Sono', frequency: 'Diária',
          context: 'Preparação do ambiente e do sistema nervoso para o desligamento.',
          smart_meta: 'Desligar ecrãs (luz azul) 60 minutos antes da hora de dormir em 100% dos dias úteis.',
          metrics: '60 min pré-sono | 100% dias úteis',
          tactical_plan: 'Ritual de Descompressão: Substituir o telemóvel por leitura física ou banho morno.\nCaverna: Quarto 100% escuro (blackout) e temperatura controlada.\nBloqueio Digital: Configurar o modo "Não Perturbar" para ativar automaticamente às 22:00.'
        },
        { 
          id: 'SON_002', category: 'Sono', name: 'Rotina de Horário', frequency: 'Diária',
          context: 'Sincronização do ritmo circadiano.',
          smart_meta: 'Acordar às 06:00 e deitar às 23:00 com variação máxima de 30 minutos.',
          metrics: 'Acordar 06:00 | Deitar 23:00',
          tactical_plan: 'Exposição Solar: Ver a luz do sol nos primeiros 15 minutos pós-despertar para regular o cortisol.\nConsistência de FDS: Manter horários próximos nos finais de semana para não gerar o "jetlag social".'
        },
        { 
          id: 'SON_003', category: 'Sono', name: 'Avaliação de Energia', frequency: 'Diária',
          context: 'Mapeamento da eficiência biológica vs. produtividade.',
          smart_meta: 'Registar o nível de disposição (1 a 10) e qualidade do sono todas as manhãs na planilha.',
          metrics: 'Escala 1-10 diária',
          tactical_plan: 'Correlação: Cruzar os dados de energia com o cumprimento das tarefas de Treino e Nutrição.\nAjuste de Carga: Se a energia estiver consistentemente abaixo de 6, reduzir o ritmo profissional e priorizar o repouso imediato.'
        },
        { 
          id: 'FAM_001', category: 'Família & Vínculos', name: 'Conexão (Liam)', frequency: 'Semanal',
          context: 'Construção de memórias e fortalecimento do vínculo paterno. A qualidade da presença é o indicador crítico de sucesso.',
          smart_meta: 'Dedicar 4 horas ininterruptas de "Tempo de Qualidade Total" (sem telemóvel/trabalho) todos os fins de semana.',
          metrics: '4h ininterruptas/FDS',
          tactical_plan: 'Modo Offline: Ao iniciar o bloco com o Liam, o telemóvel é guardado noutro cómodo.\nAtividade Ativa: Priorizar atividades que exijam interação (jogos, passeios em SP, cozinhar juntos) em vez de consumo passivo de ecrãs.\nEscuta Validada: Dedicar tempo para ouvir as histórias e descobertas dele, validando o seu mundo sem a pressa do olhar adulto.'
        },
        { 
          id: 'FAM_002', category: 'Família & Vínculos', name: 'Gestão do Ambiente', frequency: 'Diária',
          context: 'O lar como um "Quilombo Doméstico" – um espaço de refúgio, ordem e recarga energética.',
          smart_meta: 'Realizar uma ronda de organização e manutenção estética do ambiente doméstico semanalmente (30-60 min).',
          metrics: '30-60 min/semana',
          tactical_plan: 'Destralhe Semanal: Eliminar objetos que geram ruído visual e desordem, mantendo o fluxo de energia limpo.\nConserto Imediato: Pequenas reparações ou melhorias no ambiente devem ser agendadas e executadas.\nAmbiente Sensorial: Garantir que o espaço reflita a identidade afro-brasileira (decoração, aromas, som).'
        },
        { 
          id: 'FAM_003', category: 'Família & Vínculos', name: 'Manutenção Laços', frequency: 'Semanal',
          context: 'Gestão ativa da rede de apoio familiar e amigos que são "família escolhida".',
          smart_meta: 'Realizar pelo menos 1 contato ativo (chamada ou visita) com familiares próximos por semana.',
          metrics: '1 contato ativo/semana',
          tactical_plan: 'Iniciativa: Não esperar pelo contato alheio. Utilizar as manhãs de Sábado para "passar em revista" os laços familiares.\nPresença em Eventos: Priorizar datas importantes (aniversários, ritos) como marcos inegociáveis na agenda anual.'
        },
        { 
          id: 'REL_001', category: 'Relacionamento Amoroso', name: 'Tempo de Qualidade', frequency: 'Semanal',
          context: 'Manutenção da chama e prevenção da "operacionalização" do afeto.',
          smart_meta: 'Realizar 1 "Date Night" (encontro) oficial por semana, sem pauta de problemas ou logística da casa.',
          metrics: '1 Date Night/semana',
          tactical_plan: 'Ritual do Convite: Definir o plano (restaurante, cinema, passeio) com antecedência na Quarta-feira.\nDesconexão Digital: Regra de ouro: telemóveis permanecem na mala/bolso durante todo o jantar/encontro.'
        },
        { 
          id: 'REL_002', category: 'Relacionamento Amoroso', name: 'Linguagem de Amor', frequency: 'Semanal',
          context: 'Aplicação prática de atos que nutrem o parceiro conforme o seu perfil afetivo.',
          smart_meta: 'Executar pelo menos 2 "Atos de Afeto Intencionais" por semana (ex: presentes, atos de serviço, elogios).',
          metrics: '2 atos intencionais/semana',
          tactical_plan: 'Estudo do Parceiro: Identificar a linguagem primária do outro e agir sobre ela.\nPequenos Gestos: Utilizar post-its ou mensagens rápidas durante o dia para reafirmar a admiração.'
        },
        { 
          id: 'REL_003', category: 'Relacionamento Amoroso', name: 'Alinhamento (DR)', frequency: 'Mensal',
          context: 'Reuniões estratégicas de casal para evitar o acúmulo de mal-entendidos.',
          smart_meta: 'Realizar 1 conversa de alinhamento profundo por mês para rever planos, finanças e sentimentos.',
          metrics: '1 conversa profunda/mês',
          tactical_plan: 'Ambiente Safe: Escolher um momento de calma, nunca durante uma discussão ativa.\nPauta Construtiva: Falar sobre "Como estamos?" e "Quais os nossos próximos passos?" com foco em solução.'
        },
        { 
          id: 'SOC_001', category: 'Social / Lazer', name: 'Aquilombar', frequency: 'Mensal',
          context: 'Networking intencional em espaços de pertença negra.',
          smart_meta: 'Participar de 1 evento, coletivo ou encontro de profissionais/cultura negra por mês.',
          metrics: '1 evento/mês',
          tactical_plan: 'Troca de Saberes: Utilizar estes espaços para compartilhar os desafios da carreira de CMO.\nPresença Ativa: Não ser apenas um observador; contribuir com ideias ou conexões.'
        },
        { 
          id: 'SOC_002', category: 'Social / Lazer', name: 'Dança/Expressão', frequency: 'Mensal',
          context: 'Movimento, alegria e libertação de endorfinas através da cultura.',
          smart_meta: 'Frequentar 1 evento de dança/música (Baile Funk, Samba, Show) por mês para extravasar a carga de stress.',
          metrics: '1 evento cultural/mês',
          tactical_plan: 'Catarse: Permitir que o corpo se expresse sem o julgamento do "profissional sério".\nConexão SP: Aproveitar a cena cultural de São Paulo para oxigenar a mente.'
        },
        { 
          id: 'SOC_003', category: 'Social / Lazer', name: 'Pausa Regenerativa', frequency: 'Mensal',
          context: 'O direito ao descanso improdutivo (ócio criativo).',
          smart_meta: 'Reservar 1 tarde por mês para "não fazer nada" planeado, permitindo que a mente divague.',
          metrics: '1 tarde/mês',
          tactical_plan: 'Culpa Zero: Entender que o descanso é parte da produção.\nExploração Spontaneous: Sair para caminhar sem destino ou ler um livro de ficção.'
        },
        { 
          id: 'PRO_001', category: 'Profissional / Carreira', name: 'Gestão Operacional', frequency: 'Diária',
          context: 'Otimização do fluxo de trabalho da agência para libertar tempo estratégico.',
          smart_meta: 'Zerar as pendências operacionais e alinhar o cronograma do dia na primeira hora da manhã (09h-10h).',
          metrics: 'Zerar pendências (09h-10h)',
          tactical_plan: 'Triagem de Inbox: Classificar mensagens e e-mails em: Fazer Agora, Agendar ou Delegar.\nShutdown Ritual: Encerrar o expediente listando as 3 prioridades absolutas para o dia seguinte.\nAutomação: Identificar mensalmente uma tarefa repetitiva para ser automatizada.'
        },
        { 
          id: 'PRO_002', category: 'Profissional / Carreira', name: 'Prospecção & Vendas', frequency: 'Semanal',
          context: 'Garantia de fluxo de caixa e alcance da meta de 10 novos grandes clientes.',
          smart_meta: 'Realizar 5 contactos ativos (prospecção ou follow-up) 3x por semana (Ter/Qua/Qui).',
          metrics: '5 contatos ativos 3x/semana',
          tactical_plan: 'Bloco de Caça: Das 14h às 16h, o foco é exclusivo em vendas.\nLista de Ouro: Manter um CRM ativo com o "Top 20 Clientes dos Sonhos".\nProposta de Valor: Focar na solução do problema do cliente (ROI, Branding).'
        },
        { 
          id: 'PRO_003', category: 'Profissional / Carreira', name: 'Educação & Networking', frequency: 'Mensal',
          context: 'Manutenção da autoridade técnica e inserção no ecossistema de grandes produtores de SP.',
          smart_meta: 'Concluir 1 módulo de curso técnico por semana e participar em 1 evento estratégico do setor por mês.',
          metrics: '1 módulo/semana | 1 evento/mês',
          tactical_plan: 'Sexta de Lab: Reservar a manhã de sexta para estudar novas tecnologias (IA, Produção).\nConexão SP: Identificar produtores e CMOs influentes em São Paulo e solicitar cafés rápidos.'
        },
        { 
          id: 'FIN_001', category: 'Financeiro / Recursos', name: 'Registro de Fluxo', frequency: 'Diária',
          context: 'Visão clara da saúde financeira para decisões baseadas em dados.',
          smart_meta: 'Registar 100% das entradas e saídas (pessoais e profissionais) na planilha LifeOS diariamente.',
          metrics: '100% registros diários',
          tactical_plan: 'Conciliação Diária: Dedicar 5 minutos após o almoço para atualizar os gastos.\nCategorização: Manter as categorias de gastos fiéis à planilha para identificar gargalos.'
        },
        { 
          id: 'FIN_002', category: 'Financeiro / Recursos', name: 'Revisão de Metas & ROI', frequency: 'Semanal',
          context: 'Avaliação da eficácia dos investimentos e progresso rumo à liberdade financeira.',
          smart_meta: 'Realizar uma revisão profunda dos números e do retorno sobre investimento (ROI) no último dia de cada mês.',
          metrics: 'Revisão ROI mensal',
          tactical_plan: 'Análise Crítica: Comparar o faturamento real vs. a meta estipulada.\nAuditoria de Assinaturas: Cancelar ferramentas ou subscrições que não geraram valor ou lucro.'
        },
        { 
          id: 'FIN_003', category: 'Financeiro / Recursos', name: 'Aporte & Estratégia', frequency: 'Mensal',
          context: 'Transformação de lucro em ativos e reserva de segurança.',
          smart_meta: 'Destinar um valor fixo ou percentual (ex: 20%) de todas as entradas para investimentos/reservas.',
          metrics: '20% de aporte mensal',
          tactical_plan: 'Pague-se Primeiro: Realizar o aporte assim que o pagamento do cliente entrar na conta.\nDiversificação: Dividir o aporte entre Reserva de Emergência e Investimentos de Longo Prazo.'
        },
        { 
          id: 'CON_001', category: 'Contribuição Social', name: 'Trocar Informação', frequency: 'Diária',
          context: 'Disseminação de conhecimento para combater a desigualdade de acesso à informação técnica.',
          smart_meta: 'Partilhar 1 insight valioso ou resposta técnica em fóruns/grupos da comunidade negra diariamente.',
          metrics: '1 insight diário',
          tactical_plan: 'Building in Public: Partilhar nos Stories ou LinkedIn um erro que cometeu e como o resolveu.\nDisponibilidade: Reservar 10 minutos pós-almoço para responder a dúvidas.'
        },
        { 
          id: 'CON_002', category: 'Contribuição Social', name: 'Voluntariado', frequency: 'Semanal',
          context: 'Apoio técnico a instituições que partilham dos seus valores.',
          smart_meta: 'Dedicar 2 horas semanais (ou um projeto fixo mensal) para consultoria de comunicação em uma ONG.',
          metrics: '2h semanais',
          tactical_plan: 'Profissionalismo: Tratar a ONG como um cliente pagante, entregando cronogramas e resultados.\nFoco em Resultados: Priorizar ações que tragam visibilidade ou doações reais.'
        },
        { 
          id: 'CON_003', category: 'Contribuição Social', name: 'Doação', frequency: 'Mensal',
          context: 'Circulação de prosperidade financeira.',
          smart_meta: 'Realizar uma doação financeira para causa social ou manutenção de espaço sagrado até o 5.º dia útil.',
          metrics: 'Doação mensal (5º dia útil)',
          tactical_plan: 'Automação: Configurar um Pix agendado para garantir que a contribuição aconteça.\nIntencionalidade: Mentalizar a abertura de caminhos e a gratidão pela prosperidade.'
        }
      ];

      let seeded = false;
      for (const t of initialTasks) {
        if (!existingIds.has(t.id)) {
          await fetch('/api/habits', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...t, subarea: t.category, status: 0, score_quality: 3 })
          });
          seeded = true;
        }
      }

      if (existingHabits.length === 0) {
        // Seed Finance
        await fetch('/api/finances', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: 5000, category: 'Salário', type: 'income', subcategory: 'Principal' })
        });
        await fetch('/api/finances', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: 1200, category: 'Aluguel', type: 'expense', subcategory: 'Moradia' })
        });

        // Seed CRM
        await fetch('/api/crm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'Empresa Alpha', company: 'Alpha Corp', funnel_status: 'Proposta', expected_value: 15000, next_step: 'Enviar contrato' })
        });
        await fetch('/api/crm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'João Silva', company: 'Freelance', funnel_status: 'Prospecção', expected_value: 2500, next_step: 'Primeiro contato' })
        });
        seeded = true;
      }

      if (seeded) fetchData();
    };
    seed();
  }, []);

  const handleToggle = async (habit: HabitTask) => {
    const newStatus = habit.status === 1 ? 0 : 1;
    await fetch(`/api/habits/${habit.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus, score_quality: newStatus ? 3 : 0 })
    });
    fetchData();
  };

  const overallRitmo = calculateOverallRitmo();
  const displayStats = stats ? { ...stats, overall_ritmo: overallRitmo } : null;

  return (
    <div className={`min-h-screen bg-charcoal text-white transition-colors duration-500 relative overflow-hidden ${isBlacklight ? 'blacklight-mode' : ''}`}>
      <div className="scanline" />
      
      {/* Top Bar */}
      <header className="p-4 flex justify-between items-center border-b border-white/10 bg-charcoal/50 backdrop-blur-md sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-charcoal border border-white/10 flex items-center justify-center relative overflow-hidden group shadow-[0_0_20px_rgba(155,89,182,0.3)]">
            {/* Animated Rainbow Circuit Ring */}
            <div className="absolute inset-0 bg-[conic-gradient(from_0deg,#00E5FF,#2ECC71,#FFD700,#E74C3C,#9B59B6,#00E5FF)] opacity-40 animate-[spin_8s_linear_infinite]" />
            {/* Inner Mask */}
            <div className="absolute inset-[2px] bg-charcoal rounded-[14px] z-10" />
            {/* Logo Icon */}
            <Heart className="w-7 h-7 text-neon-purple group-hover:scale-110 transition-transform z-20 drop-shadow-[0_0_8px_rgba(155,89,182,0.8)]" />
            {/* Pulse Effect */}
            <div className="absolute inset-0 bg-neon-purple/5 animate-pulse z-0" />
          </div>
          <div>
            <h1 className="hud-text text-xl font-bold tracking-tighter leading-none">LifeOS</h1>
            <span className={`hud-text text-[8px] font-bold ${isBlacklight ? 'text-neon-gold' : 'text-neon-cyan'}`}>
              {isBlacklight ? 'PRIME BLACKLIGHT' : 'PRIME COMMAND'}
            </span>
          </div>
        </div>
        <button 
          onClick={() => setIsBlacklight(!isBlacklight)}
          className={`p-2 rounded-full border transition-all ${isBlacklight ? 'bg-neon-gold/20 border-neon-gold text-neon-gold' : 'bg-white/5 border-white/10 text-white'}`}
        >
          {isBlacklight ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
      </header>

      {/* Main Content */}
      <main className="max-w-md mx-auto">
        <AnimatePresence mode="wait">
          {selectedHabit ? (
            <motion.div key="detail" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <HabitDetail habit={selectedHabit} onBack={() => setSelectedHabit(null)} onToggle={handleToggle} />
            </motion.div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <Dashboard habits={habits} stats={displayStats} finances={finances} leads={leads} isBlacklight={isBlacklight} onToggle={handleToggle} onSelectHabit={setSelectedHabit} syncSpreadsheet={syncSpreadsheet} />
                </motion.div>
              )}
              {activeTab === 'tasks' && (
                <motion.div key="tasks" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <TasksScreen habits={habits} onToggle={handleToggle} onSelectHabit={setSelectedHabit} />
                </motion.div>
              )}
              {activeTab === 'finance' && (
                <motion.div key="finance" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <FinanceScreen finances={finances} />
                </motion.div>
              )}
              {activeTab === 'crm' && (
                <motion.div key="crm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <CRMScreen leads={leads} />
                </motion.div>
              )}
              {activeTab === 'reports' && (
                <motion.div key="reports" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <ReportsScreen habits={habits} finances={finances} reportData={reportData} />
                </motion.div>
              )}
              {activeTab === 'audit' && (
                <motion.div key="audit" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <AuditScreen habits={habits} metrics={metrics} />
                </motion.div>
              )}
            </>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 p-4 bg-charcoal/80 backdrop-blur-xl border-t border-white/10 z-40">
        <div className="max-w-md mx-auto flex justify-between items-center overflow-x-auto no-scrollbar gap-6 px-2">
          <NavButton active={activeTab === 'dashboard'} onClick={() => { setActiveTab('dashboard'); setSelectedHabit(null); }} icon={LayoutDashboard} label="HUD" />
          <NavButton active={activeTab === 'tasks'} onClick={() => { setActiveTab('tasks'); setSelectedHabit(null); }} icon={Target} label="Hábitos" />
          <NavButton active={activeTab === 'finance'} onClick={() => { setActiveTab('finance'); setSelectedHabit(null); }} icon={DollarSign} label="Finanças" />
          <NavButton active={activeTab === 'crm'} onClick={() => { setActiveTab('crm'); setSelectedHabit(null); }} icon={Briefcase} label="CRM" />
          <NavButton active={activeTab === 'reports'} onClick={() => { setActiveTab('reports'); setSelectedHabit(null); }} icon={FileText} label="Relatório" />
          <NavButton active={activeTab === 'audit'} onClick={() => { setActiveTab('audit'); setSelectedHabit(null); }} icon={MessageSquare} label="Audit" />
        </div>
      </nav>
    </div>
  );
}

function NavButton({ active, onClick, icon: Icon, label }: { active: boolean, onClick: () => void, icon: any, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center gap-1 transition-all ${active ? 'text-neon-cyan scale-110' : 'text-white/40'}`}
    >
      <Icon className={`w-6 h-6 ${active ? 'drop-shadow-[0_0_8px_rgba(0,229,255,0.8)]' : ''}`} />
      <span className="hud-text text-[8px]">{label}</span>
    </button>
  );
}

function AuditScreen({ habits, metrics }: { habits: HabitTask[], metrics: DailyMetrics | null }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => { scrollToBottom(); }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg = input;
    setInput("");
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    
    setIsLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: userMsg,
        config: { systemInstruction: "Você é o LifeOS PRIME, um auditor implacável e cirúrgico. Foco em dados e eficiência. Leonardo é o usuário." }
      });
      setMessages(prev => [...prev, { role: 'model', text: response.text || "..." }]);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-160px)] p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="hud-text text-xl border-b-2 border-neon-purple pb-1 inline-block text-neon-purple">Auditoria IA</h1>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2 custom-scrollbar">
        {messages.length === 0 && (
          <div className="text-center py-12 opacity-30">
            <MessageSquare className="w-12 h-12 mx-auto mb-4" />
            <p className="hud-text text-xs">Aguardando comando do LifeOS PRIME...</p>
          </div>
        )}
        {messages.map((m, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`max-w-[85%] p-4 rounded-2xl cyber-card ${m.role === 'user' ? 'bg-neon-purple/10 border-neon-purple/30' : 'bg-white/5 border-white/10'}`}>
              <p className="text-sm whitespace-pre-wrap leading-relaxed">{m.text}</p>
            </div>
          </motion.div>
        ))}
        <div ref={chatEndRef} />
      </div>

      <div className="flex gap-2">
        <input 
          type="text" 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Comando para o PRIME..."
          className="flex-1 bg-white/5 border border-white/10 rounded-xl p-4 text-white focus:outline-none focus:border-neon-purple"
        />
        <button 
          onClick={handleSend}
          disabled={isLoading}
          className="bg-neon-purple p-4 rounded-xl shadow-[0_0_15px_rgba(155,89,182,0.4)] disabled:opacity-50"
        >
          <Send className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}
