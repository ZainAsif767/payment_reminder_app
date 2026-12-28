import './loading.css'

export function Pending({ children }: { children: string }) {
  return (
    <span className="pending" role="status">
      <span>{children}</span>
    </span>
  )
}

export function PlanSkeleton() {
  return (
    <>
      <section className="cash plan-skeleton">
        <Pending>Loading your plan…</Pending>
        <div aria-hidden="true">
          <i className="placeholder" />
          <i className="placeholder" />
          <i className="placeholder" />
        </div>
      </section>
      <section className="timeline" aria-hidden="true">
        {[0, 1, 2, 3].map((row) => (
          <div className="timeline-skeleton" key={row}>
            <i className="placeholder" />
            <i className="placeholder" />
          </div>
        ))}
      </section>
    </>
  )
}

export function WorkspaceSkeleton({ view }: { view: 'Today' | 'People' | 'Calendar' | 'Plan' }) {
  if (view === 'Plan') {
    return (
      <div className="payday">
        <PlanSkeleton />
      </div>
    )
  }

  const calendar = view === 'Calendar'
  return (
    <div className={calendar ? 'workspace by-date' : 'workspace'}>
      <div className="ledger ledger-skeleton">
        <header>
          {calendar ? (
            <i className="placeholder" aria-hidden="true" />
          ) : (
            <Pending>{view === 'People' ? 'Loading promises…' : 'Loading payments…'}</Pending>
          )}
          <i className="placeholder" aria-hidden="true" />
        </header>
        <div className="filters" aria-hidden="true">
          {[0, 1, 2, 3].map((filter) => (
            <i key={filter} className="placeholder" />
          ))}
        </div>
        <ul aria-hidden="true">
          {[0, 1, 2, 3].map((row) => (
            <li key={row}>
              <i className="placeholder" />
              <div className="line-pair">
                <i className="placeholder" />
                <i className="placeholder" />
              </div>
              <i className="placeholder" />
              <i className="placeholder" />
            </li>
          ))}
        </ul>
      </div>
      <div className="agenda">
        <div className="calendar">
          <img src="/hills.webp" alt="" />
          <div className="calendar-body month-skeleton">
            {calendar ? (
              <Pending>Loading calendar…</Pending>
            ) : (
              <i className="placeholder" aria-hidden="true" />
            )}
            <div className="days" aria-hidden="true">
              {Array.from({ length: 35 }, (_, day) => (
                <i key={day} className="placeholder" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
