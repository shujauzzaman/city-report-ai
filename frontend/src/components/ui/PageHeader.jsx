import { useEffect } from 'react'

// Title block at the top of every page. Also sets the browser tab title.
// actionsDesktopOnly: hide the actions on phones, e.g. when the bottom tab bar already offers them
export default function PageHeader({ title, subtitle, eyebrow, actions, docTitle, actionsDesktopOnly = false }) {
  useEffect(() => {
    const t = docTitle || (typeof title === 'string' ? title : null)
    document.title = t ? `${t} · Smart City` : 'Smart City Reporting'
  }, [title, docTitle])

  return (
    <div className="mb-6 sm:mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between animate-fade-up">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow text-brand mb-1.5">{eyebrow}</p>}
        <h1 className="font-display text-2xl sm:text-[1.7rem] font-bold text-brand-dark tracking-tight leading-tight">
          {title}
        </h1>
        {subtitle && <p className="text-sm text-gray-500 mt-1.5">{subtitle}</p>}
      </div>
      {actions && <div className={`${actionsDesktopOnly ? 'hidden md:flex' : 'flex'} flex-wrap gap-2 shrink-0`}>{actions}</div>}
    </div>
  )
}
