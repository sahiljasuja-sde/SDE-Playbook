export type LayoutMode = 'docs' | 'roadmap' | 'directory'

export const SITE_CONFIG = {
  title: 'SDE Playbook',
  subtitle: 'Interview Prep & Systems Handbook',
} as const

export interface SectionConfig {
  label: string
  slug: string
  icon: string
  layout: LayoutMode
  description: string
}

export const sections: SectionConfig[] = [
  { label: 'Roadmap', slug: 'roadmap', icon: 'map', layout: 'roadmap', description: 'Prepare by stage and role' },
  { label: 'DSA', slug: 'dsa', icon: 'braces', layout: 'docs', description: 'Patterns, solutions, and trade-offs' },
  { label: 'LLD', slug: 'lld', icon: 'boxes', layout: 'docs', description: 'Object modeling and machine coding' },
  { label: 'HLD', slug: 'hld', icon: 'network', layout: 'docs', description: 'Distributed systems and architecture' },
  { label: 'CS Core', slug: 'cs-core', icon: 'cpu', layout: 'docs', description: 'C/C++, operating systems, concurrency, databases, and networks' },
  { label: 'AI Engineer', slug: 'ai-roadmap', icon: 'map', layout: 'docs', description: 'LLM, RAG, agents, and production AI learning path' },
  { label: 'Companies', slug: 'companies', icon: 'building', layout: 'directory', description: 'Interview patterns by company' },
  { label: 'AI Assisted', slug: 'ai-assisted', icon: 'sparkles', layout: 'docs', description: 'Practical AI workflows for engineers' },
  { label: 'Experiences', slug: 'experiences', icon: 'messages', layout: 'directory', description: 'Round-by-round interview reports' },
]
