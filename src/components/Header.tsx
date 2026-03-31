import { motion, AnimatePresence } from 'framer-motion'
import type { Task } from '../types'
import { Search, Terminal, Zap, AlertTriangle, CheckCircle2, Sun, Moon, Cpu } from 'lucide-react'
import { isPast, isToday, parseISO } from 'date-fns'

interface Props {
  tasks: Task[]
  search: string
  onSearchChange: (val: string) => void
  filterPriority: string
  onFilterPriority: (val: string) => void
  theme: 'dark' | 'light'
  onToggleTheme: () => void
}

export function Header({ tasks, search, onSearchChange, filterPriority, onFilterPriority, theme, onToggleTheme }: Props) {
  const total      = tasks.length
  const done       = tasks.filter(t => t.status === 'done').length
  const inProgress = tasks.filter(t => t.status === 'in_progress').length
  const overdue    = tasks.filter(t => {
    if (!t.due_date || t.status === 'done') return false
    return isPast(parseISO(t.due_date)) && !isToday(parseISO(t.due_date))
  }).length
  const pct = total > 0 ? Math.round((done / total) * 100) : 0

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md"
      style={{ backgroundColor: 'color-mix(in srgb, var(--c-bg) 90%, transparent)', borderBottom: '1px solid var(--c-border)' }}>

      {/* Animated top bar */}
      <motion.div
        style={{ height: '2px', background: 'linear-gradient(to right, transparent, var(--c-amber), transparent)' }}
        animate={{ opacity: [0.4, 0.8, 0.4] }}
        transition={{ repeat: Infinity, duration: 3 }}
      />

      <div className="max-w-screen-2xl mx-auto px-5 py-3">
        <div className="flex items-center gap-3 flex-wrap">

          {/* Brand */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="relative w-9 h-9 flex items-center justify-center rounded-sm"
              style={{ border: '1px solid var(--c-amber-hi)', backgroundColor: 'var(--c-amber-low)' }}>
              <Terminal size={15} style={{ color: 'var(--c-amber)' }} />
              <motion.span
                className="absolute -top-1 -right-1 w-2 h-2 rounded-full"
                style={{ backgroundColor: 'var(--c-amber)' }}
                animate={{ scale: [1, 1.4, 1], opacity: [1, 0.5, 1] }}
                transition={{ repeat: Infinity, duration: 2 }}
              />
            </div>
            <div className="hidden sm:block">
              <div className="flex items-center gap-1">
                <span className="font-mono text-xs font-bold tracking-widest uppercase" style={{ color: 'var(--c-amber)' }}>Task</span>
                <span className="font-mono text-xs font-bold tracking-widest uppercase" style={{ color: 'var(--c-text)' }}>Board</span>
              </div>
              <p className="font-mono text-[9px] tracking-widest" style={{ color: 'var(--c-text2)' }}>sys // next play</p>
            </div>
          </div>

          {/* Progress bar + stats */}
          <div className="hidden lg:flex items-center gap-3 flex-1 mx-2">
            {/* Completion bar */}
            <div className="flex items-center gap-2">
              <div className="w-28 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--c-border)' }}>
                <motion.div
                  className="h-full rounded-full"
                  style={{ backgroundColor: 'var(--c-success)' }}
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                />
              </div>
              <span className="font-mono text-[10px]" style={{ color: 'var(--c-success)' }}>{pct}%</span>
            </div>

            <div style={{ width: '1px', height: '16px', backgroundColor: 'var(--c-border)' }} />

            {/* Stat chips */}
            <div className="flex items-center gap-1.5">
              <StatChip icon={<CheckCircle2 size={10} />} value={`${done}/${total}`} label="done" color="var(--c-success)" />
              <StatChip icon={<Zap size={10} />} value={String(inProgress)} label="active" color="var(--c-info)" />
              <AnimatePresence>
                {overdue > 0 && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                  >
                    <StatChip icon={<AlertTriangle size={10} />} value={String(overdue)} label="overdue" color="var(--c-danger)" pulse />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {/* Search */}
            <div className="relative">
              <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--c-text2)' }} />
              <span className="absolute left-[22px] top-1/2 -translate-y-1/2 font-mono text-[11px] select-none" style={{ color: 'var(--c-text2)' }}>&gt;</span>
              <input
                type="text"
                value={search}
                onChange={e => onSearchChange(e.target.value)}
                placeholder="search..."
                className="w-36 sm:w-44 rounded-sm pl-9 pr-3 py-1.5 text-[11px] font-mono outline-none transition-all"
                style={{
                  backgroundColor: 'var(--c-bg-input)',
                  border: '1px solid var(--c-border)',
                  color: 'var(--c-text)',
                }}
                onFocus={e => (e.target.style.borderColor = 'var(--c-amber-hi)')}
                onBlur={e => (e.target.style.borderColor = 'var(--c-border)')}
              />
            </div>

            {/* Priority filter */}
            <div className="relative hidden sm:block">
              <Cpu size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--c-text2)' }} />
              <select
                value={filterPriority}
                onChange={e => onFilterPriority(e.target.value)}
                className="appearance-none rounded-sm pl-7 pr-3 py-1.5 text-[11px] font-mono outline-none cursor-pointer transition-all"
                style={{ backgroundColor: 'var(--c-bg-input)', border: '1px solid var(--c-border)', color: 'var(--c-text)' }}
              >
                <option value="">all</option>
                <option value="high">!! high</option>
                <option value="normal">-- norm</option>
                <option value="low">.. low</option>
              </select>
            </div>

            {/* Theme toggle */}
            <motion.button
              onClick={onToggleTheme}
              whileTap={{ scale: 0.9 }}
              whileHover={{ scale: 1.05 }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm font-mono text-[10px] tracking-widest transition-colors"
              style={{ border: '1px solid var(--c-border)', color: 'var(--c-text2)', backgroundColor: 'var(--c-bg-input)' }}
              onMouseEnter={e => { (e.currentTarget.style.borderColor = 'var(--c-amber-hi)'); (e.currentTarget.style.color = 'var(--c-amber)') }}
              onMouseLeave={e => { (e.currentTarget.style.borderColor = 'var(--c-border)'); (e.currentTarget.style.color = 'var(--c-text2)') }}
            >
              <AnimatePresence mode="wait">
                <motion.span
                  key={theme}
                  initial={{ rotate: -30, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 30, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
                </motion.span>
              </AnimatePresence>
              <span className="hidden md:inline">{theme === 'dark' ? 'LIGHT' : 'DARK'}</span>
            </motion.button>
          </div>

        </div>
      </div>
    </header>
  )
}

function StatChip({ icon, value, label, color, pulse }: {
  icon: React.ReactNode
  value: string
  label: string
  color: string
  pulse?: boolean
}) {
  return (
    <div className="flex items-center gap-1.5 px-2 py-1 rounded-sm font-mono text-[10px]"
      style={{
        color,
        border: `1px solid color-mix(in srgb, ${color} 25%, transparent)`,
        backgroundColor: `color-mix(in srgb, ${color} 6%, transparent)`,
      }}>
      {pulse
        ? <motion.span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }}
            animate={{ opacity: [1, 0.3, 1] }} transition={{ repeat: Infinity, duration: 1 }} />
        : icon
      }
      <span className="font-semibold">{value}</span>
      <span style={{ color: `color-mix(in srgb, ${color} 60%, transparent)` }}>{label}</span>
    </div>
  )
}
