import { ArrowUpRight } from 'lucide-react'
import { auth, links } from '../../content'

export function Byline() {
  return (
    <a
      className="byline"
      href={links.author}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={auth.bylineLabel}
    >
      {auth.byline} <ArrowUpRight aria-hidden="true" />
    </a>
  )
}

export default function Brand({ byline = true }: { byline?: boolean }) {
  return (
    <div className="brand">
      <img width="41" height="41" src="/duewise.svg" alt="" />
      <div className="wordmark">
        Duewise
        {byline && <Byline />}
      </div>
    </div>
  )
}
