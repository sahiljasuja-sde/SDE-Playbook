import { useEffect, useState } from 'react'
import mermaid from 'mermaid'

function getThemeVariables(theme: string) {
  if (theme === 'light') {
    return {
      background: '#f5f9ff',
      primaryColor: '#e8f3ff',
      primaryTextColor: '#18324f',
      primaryBorderColor: '#78aee0',
      lineColor: '#5487b5',
      secondaryColor: '#f0f7ff',
      tertiaryColor: '#ffffff',
      mainBkg: '#e8f3ff',
      nodeBorder: '#78aee0',
      clusterBkg: '#f0f7ff',
      clusterBorder: '#b8d2ed',
      titleColor: '#18324f',
      edgeLabelBackground: '#f5f9ff',
      nodeTextColor: '#18324f',
      fontFamily: 'Inter, ui-sans-serif, sans-serif',
    }
  }

  return {
    background: '#101b2c',
    primaryColor: '#1b3450',
    primaryTextColor: '#e4efff',
    primaryBorderColor: '#5489bd',
    lineColor: '#83b6e8',
    secondaryColor: '#17283e',
    tertiaryColor: '#1d3048',
    mainBkg: '#1b3450',
    nodeBorder: '#5489bd',
    clusterBkg: '#14243a',
    clusterBorder: '#385b80',
    titleColor: '#e4efff',
    edgeLabelBackground: '#101b2c',
    nodeTextColor: '#e4efff',
    fontFamily: 'Inter, ui-sans-serif, sans-serif',
  }
}

export function MermaidDiagram({ chart }: { chart: string }) {
  const [svg, setSvg] = useState('')
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'dark')

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setTheme(document.documentElement.dataset.theme || 'dark')
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    let active = true
    const render = async () => {
      try {
        const id = `mermaid-${Math.random().toString(36).slice(2)}`
        mermaid.initialize({
          startOnLoad: false,
          theme: 'base',
          themeVariables: getThemeVariables(theme),
          securityLevel: 'loose',
        })
        const { svg } = await mermaid.render(id, chart)
        if (active) setSvg(svg)
      } catch {
        if (active) setSvg('<p>Unable to render diagram.</p>')
      }
    }
    render()
    return () => { active = false }
  }, [chart, theme])

  return <div className="mermaid-scroll my-6 overflow-x-auto rounded-xl border border-[var(--border)] p-5" dangerouslySetInnerHTML={{ __html: svg }} />
}
