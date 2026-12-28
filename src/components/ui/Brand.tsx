import { ArrowUpRight } from 'lucide-react'

export default function Brand() {
  return (
    <div className="brand">
      <img width="41" height="41" src="/duewise.svg" alt="" />
      <div className="wordmark">
        Duewise
        <a
          className="byline"
          href="https://github.com/ZainAsif767"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="By Zain — GitHub profile (opens in a new tab)"
        >
          By Zain <ArrowUpRight aria-hidden="true" />
        </a>
      </div>
    </div>
  )
}
