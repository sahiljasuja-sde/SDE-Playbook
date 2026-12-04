import { sections } from '../config/sections.config'

export interface TopicFrontmatter {
  title: string
  subsection?: string
  order?: number
  difficulty?: string
  companies?: string[]
  tags?: string[]
  role?: string
  verdict?: string
  timeComplexity?: string
  spaceComplexity?: string
  metrics?: Record<string, string>
}

export interface Topic {
  section: string
  slug: string
  folderPath: string[]
  path: string
  frontmatter: TopicFrontmatter
  markdown: string
}

const rawModules = import.meta.glob('/src/content/**/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>

function parseScalar(value: string): unknown {
  value = value.trim()
  if (value.startsWith('[') && value.endsWith(']')) {
    return value.slice(1, -1).split(',').map((item) => item.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean)
  }
  if (/^\d+$/.test(value)) return Number(value)
  return value.replace(/^['"]|['"]$/g, '')
}

export function parseFrontmatter(source: string): { frontmatter: TopicFrontmatter; markdown: string } {
  if (!source.startsWith('---')) return { frontmatter: { title: 'Untitled' }, markdown: source }
  const end = source.indexOf('\n---', 3)
  if (end === -1) return { frontmatter: { title: 'Untitled' }, markdown: source }
  const block = source.slice(3, end).trim()
  const result: Record<string, unknown> = {}
  let currentKey = ''
  block.split('\n').forEach((line) => {
    const match = line.match(/^([a-zA-Z]+):\s*(.*)$/)
    if (match) {
      currentKey = match[1]
      result[currentKey] = parseScalar(match[2])
    }
  })
  return { frontmatter: result as unknown as TopicFrontmatter, markdown: source.slice(end + 4).trimStart() }
}

export const topics: Topic[] = Object.entries(rawModules).map(([path, source]) => {
  const normalized = path.replace('/src/content/', '')
  const [section, ...rest] = normalized.split('/')
  const slug = rest.join('/').replace(/\.md$/, '')
  const folderPath = rest.slice(0, -1)
  const parsed = parseFrontmatter(source)
  return {
    section,
    slug,
    folderPath,
    path,
    frontmatter: parsed.frontmatter,
    markdown: parsed.markdown,
  }
}).sort((a, b) => (a.frontmatter.order ?? 999) - (b.frontmatter.order ?? 999) || a.slug.localeCompare(b.slug))

export function getTopicsForSection(slug: string) {
  return topics.filter((topic) => topic.section === slug)
}

export function getTopic(section: string, slug: string) {
  const topic = topics.find((item) => item.section === section && item.slug === slug)
  if (topic) return topic

  const roadmapPrefix = '10-roadmap-40-problems/'
  if (section === 'lld' && slug.startsWith(roadmapPrefix)) {
    const previousSlug = slug.slice(roadmapPrefix.length)
    if (!previousSlug.includes('/')) {
      const movedTopics = topics.filter((item) =>
        item.section === section
        && item.slug.startsWith(roadmapPrefix)
        && item.slug.endsWith(`/${previousSlug}`),
      )
      if (movedTopics.length === 1) return movedTopics[0]
    }
  }

  if (slug.includes('/')) return undefined

  const legacyMatches = topics.filter((item) => item.section === section && item.slug.split('/').pop() === slug)
  return legacyMatches.reduce((best, item) =>
    !best || item.folderPath.length < best.folderPath.length ? item : best,
  undefined as Topic | undefined)
}

export function getSection(slug: string) {
  return sections.find((section) => section.slug === slug)
}

export function getDefaultTopic(section: string) {
  return getTopicsForSection(section)[0]
}
