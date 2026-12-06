import { isValidElement, useEffect, useState, type KeyboardEvent, type ReactNode } from 'react'
import { PROGRESS_UPDATED_EVENT } from '../lib/progressEvents'
import { getProgressValue, setProgressValue } from '../lib/progressStorage'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import { Check, Copy } from 'lucide-react'
import { MermaidDiagram } from './MermaidDiagram'

const HLD_CODE_TAB_MARKER = '<!-- HLD_CODE_TAB -->'
type CompanyTabId = 'dsa' | 'lld' | 'behavioral' | 'other'

const COMPANY_TABS: { id: CompanyTabId; label: string; marker: string }[] = [
  { id: 'dsa', label: 'DSA', marker: '<!-- COMPANY_TAB_DSA -->' },
  { id: 'lld', label: 'LLD', marker: '<!-- COMPANY_TAB_LLD -->' },
  { id: 'behavioral', label: 'Behavioral', marker: '<!-- COMPANY_TAB_BEHAVIORAL -->' },
  { id: 'other', label: 'Other Important', marker: '<!-- COMPANY_TAB_OTHER -->' },
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function normalizeMathEntities() {
  return (tree: unknown) => {
    const visit = (node: unknown) => {
      if (!isRecord(node)) return

      const properties = isRecord(node.properties) ? node.properties : undefined
      const classes = properties?.className
      const isMathCode =
        Array.isArray(classes) ? classes.includes('language-math')
          : typeof classes === 'string' && classes.split(' ').includes('language-math')

      if (node.type === 'element' && node.tagName === 'code' && isMathCode && Array.isArray(node.children)) {
        node.children.forEach((child) => {
          if (isRecord(child) && child.type === 'text' && typeof child.value === 'string') {
            child.value = child.value.replace(/&lt;/g, '<').replace(/&gt;/g, '>')
          }
        })
      }

      if (Array.isArray(node.children)) node.children.forEach(visit)
    }

    visit(tree)
  }
}

function CodeBlock({ language, children }: { language: string; children: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(children)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1400)
  }
  return (
    <div className="code-card my-5 overflow-hidden rounded-xl border border-[var(--border)]">
      <div className="code-header flex items-center justify-between border-b border-[var(--border)] px-4 py-2">
        <span className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">{language || 'code'}</span>
        <button onClick={copy} className="copy-button inline-flex items-center gap-1.5 text-xs" aria-label="Copy code">
          {copied ? <Check size={14} /> : <Copy size={14} />}{copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4"><code>{children}</code></pre>
    </div>
  )
}

function headingText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(headingText).join('')
  if (isValidElement<{ children?: ReactNode }>(node)) return headingText(node.props.children)
  return ''
}

export function MarkdownRenderer({ markdown, storageKey }: { markdown: string; storageKey: string }) {
  const [selectedTabs, setSelectedTabs] = useState<Record<string, 'deep-dive' | 'cpp-code'>>({})
  const [selectedCompanyTabs, setSelectedCompanyTabs] = useState<Record<string, CompanyTabId>>({})
  const isTargetDsaQuestion =
    (storageKey.startsWith('milestones:dsa/01-arrays-and-hashing/')
    || storageKey.startsWith('milestones:dsa/00-top-160/')
    || storageKey.startsWith('milestones:dsa/02-two-pointers/')
    || storageKey.startsWith('milestones:dsa/03-sliding-window/')
    || storageKey.startsWith('milestones:dsa/05-binary-search/')
    || storageKey.startsWith('milestones:dsa/09-trees-bfs-and-dfs/')
    || storageKey.startsWith('milestones:dsa/10-binary-search-trees/')
    || storageKey.startsWith('milestones:dsa/11-tries/')
    || storageKey.startsWith('milestones:dsa/16-dynamic-programming/')
    )
    && !storageKey.endsWith('/_overview')
    && !storageKey.endsWith('/_pattern-guide')
  const tabIdPrefix = storageKey.replace(/[^a-zA-Z0-9_-]/g, '-')
  const companyTabPositions = COMPANY_TABS.map((tab) => ({
    ...tab,
    index: markdown.indexOf(tab.marker),
    occursOnce: markdown.split(tab.marker).length === 2,
  }))
  const hasCompanyTabs = companyTabPositions.every((tab) => tab.index !== -1 && tab.occursOnce)
  const companyTabContent: Partial<Record<CompanyTabId, string>> = {}
  if (hasCompanyTabs) {
    companyTabPositions.forEach((tab, index) => {
      const nextTab = companyTabPositions[index + 1]
      companyTabContent[tab.id] = markdown.slice(
        tab.index + tab.marker.length,
        nextTab?.index ?? markdown.length,
      )
    })
  }
  const selectedCompanyTab = selectedCompanyTabs[storageKey] ?? 'dsa'
  const tabMarkerIndex = markdown.indexOf(HLD_CODE_TAB_MARKER)
  const hasHldCodeTab = tabMarkerIndex !== -1
  const deepDiveMarkdown = hasHldCodeTab ? markdown.slice(0, tabMarkerIndex) : markdown
  const cppCodeMarkdown = hasHldCodeTab ? markdown.slice(tabMarkerIndex + HLD_CODE_TAB_MARKER.length) : ''
  const selectedTab = selectedTabs[storageKey] ?? 'deep-dive'
  const displayedMarkdown = hasCompanyTabs
    ? companyTabContent[selectedCompanyTab] ?? ''
    : selectedTab === 'cpp-code' ? cppCodeMarkdown : deepDiveMarkdown
  const checklistStorageKey = hasCompanyTabs ? `${storageKey}:${selectedCompanyTab}` : storageKey

  useEffect(() => {
    const root = document.querySelector('.markdown-body')
    if (!root) return
    let saved: boolean[] = []
    let savedValue = getProgressValue(checklistStorageKey)
    if (!hasCompanyTabs && savedValue === null && storageKey.startsWith('milestones:lld/10-roadmap-40-problems/')) {
      const topicParts = storageKey.slice('milestones:'.length).split('/')
      const legacyKey = `milestones:lld/10-roadmap-40-problems/${topicParts[topicParts.length - 1]}`
      savedValue = getProgressValue(legacyKey)
      if (savedValue !== null) setProgressValue(checklistStorageKey, savedValue)
    }
    if (!hasCompanyTabs && savedValue === null && storageKey.split('/').length > 2) {
      const firstSlash = storageKey.indexOf('/')
      const legacyKey = `${storageKey.slice(0, firstSlash)}/${storageKey.slice(storageKey.lastIndexOf('/') + 1)}`
      savedValue = getProgressValue(legacyKey)
      if (savedValue !== null) setProgressValue(checklistStorageKey, savedValue)
    }
    try { saved = JSON.parse(savedValue || '[]') } catch { saved = [] }
    const boxes = Array.from(root.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'))
    boxes.forEach((box, index) => {
      box.checked = saved[index] ?? false
      box.disabled = false
      box.addEventListener('change', () => {
        const values = boxes.map((item) => item.checked)
        setProgressValue(checklistStorageKey, JSON.stringify(values))
        window.dispatchEvent(new Event(PROGRESS_UPDATED_EVENT))
      })
    })
  }, [checklistStorageKey, displayedMarkdown, hasCompanyTabs, storageKey])

  useEffect(() => {
    window.dispatchEvent(new Event('markdown-content-updated'))
  }, [displayedMarkdown])

  const renderedMarkdown = (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[normalizeMathEntities, rehypeKatex]}
      components={{
        h2: ({ children, ...props }) => {
          const id = headingText(children).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
          return <h2 id={id} {...props}>{children}</h2>
        },
        h3: ({ children, ...props }) => {
          const id = headingText(children).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
          return <h3 id={id} {...props}>{children}</h3>
        },
        a({ href, children, ...props }) {
          const isExternal = href?.startsWith('https://') || href?.startsWith('http://')
          return (
            <a
              href={href}
              {...props}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
            >
              {children}
            </a>
          )
        },
        code({ className, children, ...props }) {
          const language = className?.replace('language-', '') || ''
          const rawText = String(children)
          const text = rawText.replace(/\n$/, '')
          if (language === 'mermaid') return <MermaidDiagram chart={text} />
          const inline = (props as { inline?: boolean }).inline
            ?? (!className && !rawText.endsWith('\n'))
          if (inline) {
            return <code className={isTargetDsaQuestion ? 'inline-code-plain' : 'inline-code'} {...props}>{children}</code>
          }
          if (isTargetDsaQuestion && language !== 'cpp') {
            return <pre className="article-plain-code"><code>{text}</code></pre>
          }
          return <CodeBlock language={language} children={text} />
        },
        pre({ children }) {
          return <>{children}</>
        },
        input({ checked, ...props }) {
          return <input type="checkbox" checked={!!checked} readOnly={false} {...props} />
        },
        table({ children }) {
          if (isTargetDsaQuestion) {
            return <div className="plain-table-scroll"><table className="plain-markdown-table">{children}</table></div>
          }
          return <div className="table-scroll overflow-x-auto"><table>{children}</table></div>
        },
      }}
    >{displayedMarkdown}</ReactMarkdown>
  )

  const tabClasses = (isSelected: boolean) =>
    `border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
      isSelected
        ? 'border-sky-500 text-sky-700 dark:text-sky-300'
        : 'border-transparent text-[var(--muted)] hover:text-sky-700 dark:hover:text-sky-300'
    }`

  if (hasCompanyTabs) {
    const companyPanelId = `${tabIdPrefix}-company-content-panel`
    const selectedCompanyTabId = `${tabIdPrefix}-company-${selectedCompanyTab}-tab`
    const handleCompanyTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
      const currentIndex = COMPANY_TABS.findIndex((tab) => tab.id === selectedCompanyTab)
      let nextIndex: number | undefined
      if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % COMPANY_TABS.length
      else if (event.key === 'ArrowLeft') nextIndex = (currentIndex + COMPANY_TABS.length - 1) % COMPANY_TABS.length
      else if (event.key === 'Home') nextIndex = 0
      else if (event.key === 'End') nextIndex = COMPANY_TABS.length - 1
      if (nextIndex === undefined) return

      event.preventDefault()
      const nextTab = COMPANY_TABS[nextIndex]
      setSelectedCompanyTabs((current) => ({ ...current, [storageKey]: nextTab.id }))
      document.getElementById(`${tabIdPrefix}-company-${nextTab.id}-tab`)?.focus()
    }

    return (
      <>
        <div className="mb-5 flex flex-wrap border-b border-[var(--border)]" role="tablist" aria-label="Company interview preparation">
          {COMPANY_TABS.map((tab) => {
            const isSelected = tab.id === selectedCompanyTab
            const tabId = `${tabIdPrefix}-company-${tab.id}-tab`
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={tabId}
                aria-selected={isSelected}
                aria-controls={companyPanelId}
                tabIndex={isSelected ? 0 : -1}
                className={tabClasses(isSelected)}
                onClick={() => setSelectedCompanyTabs((current) => ({ ...current, [storageKey]: tab.id }))}
                onKeyDown={handleCompanyTabKeyDown}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
        <div role="tabpanel" id={companyPanelId} aria-labelledby={selectedCompanyTabId}>
          {renderedMarkdown}
        </div>
      </>
    )
  }

  if (!hasHldCodeTab) return renderedMarkdown

  const isDeepDiveSelected = selectedTab === 'deep-dive'
  const deepDiveTabId = `${tabIdPrefix}-deep-dive-tab`
  const cppCodeTabId = `${tabIdPrefix}-cpp-code-tab`
  const tabPanelId = `${tabIdPrefix}-content-panel`
  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    let nextTab: 'deep-dive' | 'cpp-code' | undefined
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      nextTab = isDeepDiveSelected ? 'cpp-code' : 'deep-dive'
    } else if (event.key === 'Home') {
      nextTab = 'deep-dive'
    } else if (event.key === 'End') {
      nextTab = 'cpp-code'
    }

    if (!nextTab) return
    event.preventDefault()
    const tab = nextTab
    setSelectedTabs((current) => ({ ...current, [storageKey]: tab }))
    document.getElementById(tab === 'deep-dive' ? deepDiveTabId : cppCodeTabId)?.focus()
  }
  return (
    <>
      <div className="mb-5 flex border-b border-[var(--border)]" role="tablist" aria-label="HLD topic content">
        <button
          type="button"
          role="tab"
          id={deepDiveTabId}
          aria-selected={isDeepDiveSelected}
          aria-controls={tabPanelId}
          tabIndex={isDeepDiveSelected ? 0 : -1}
          className={tabClasses(isDeepDiveSelected)}
          onClick={() => setSelectedTabs((current) => ({ ...current, [storageKey]: 'deep-dive' }))}
          onKeyDown={handleTabKeyDown}
        >
          Deep Dive
        </button>
        <button
          type="button"
          role="tab"
          id={cppCodeTabId}
          aria-selected={!isDeepDiveSelected}
          aria-controls={tabPanelId}
          tabIndex={isDeepDiveSelected ? -1 : 0}
          className={tabClasses(!isDeepDiveSelected)}
          onClick={() => setSelectedTabs((current) => ({ ...current, [storageKey]: 'cpp-code' }))}
          onKeyDown={handleTabKeyDown}
        >
          C++ Code
        </button>
      </div>
      <div role="tabpanel" id={tabPanelId} aria-labelledby={isDeepDiveSelected ? deepDiveTabId : cppCodeTabId}>
        {renderedMarkdown}
      </div>
    </>
  )
}
