import { useMemo } from 'react'
import { useKnows, useLayout, useStats, useView } from '../model/derive'
import { generate, stopGenerate } from '../model/run'
import { useReadOnly, useStore } from '../model/store'
import type { Arrangement } from '../model/types'
import { Section } from '../panels/ui'

export function StepSeating() {
  const doc = useStore((s) => s.doc)
  const run = useStore((s) => s.run)
  const rank = useStore((s) => s.rank)
  const viewId = useStore((s) => s.viewId)
  const colorBy = useStore((s) => s.colorBy)
  const highlight = useStore((s) => s.highlight)
  const showCouples = useStore((s) => s.showCouples)
  const showFamilies = useStore((s) => s.showFamilies)
  const showEarshot = useStore((s) => s.showEarshot)
  const set = useStore((s) => s.set)
  const update = useStore((s) => s.update)
  const updateResult = useStore((s) => s.updateResult)
  const setStep = useStore((s) => s.setStep)
  const readOnly = useReadOnly()
  const v = useView()
  const knows = useKnows()
  const stats = useStats(v.layout, v.seating, knows)
  const current = useLayout()
  const arr = v.arrangement

  const list = useMemo(() => {
    const a = [...doc.arrangements]
    return rank === 'score' ? a.sort((x, y) => y.score - x.score || x.at - y.at) : a.sort((x, y) => y.at - x.at)
  }, [doc.arrangements, rank])
  const numbering = useMemo(() => new Map([...doc.arrangements].sort((a, b) => a.at - b.at).map((a, i) => [a.id, i + 1])), [doc.arrangements])
  const catLabels = doc.labels.filter((l) => l.kind === 'category')
  const hlValues = highlight ? [...new Set(doc.guests.map((g) => g.labels[highlight.labelId]).filter((x) => x !== undefined && x !== '').map(String))] : []
  const tooFew = current.seats.length < doc.guests.length

  const restorePlan = (a: Arrangement) => update((d) => {
    d.tables = structuredClone(a.plan.tables)
    d.decor = structuredClone(a.plan.decor)
    d.removedSeats = [...a.plan.removedSeats]
    d.addedSeats = [...(a.plan.addedSeats ?? [])]
    d.turned = { ...(a.plan.turned ?? {}) }
    d.room.w = a.plan.w
    d.room.h = a.plan.h
  })

  return (
    <div className="panel">
      <Section title="Seating arrangements">
        <label className="field">
          <span>How well should guests know the people sitting near them?</span>
          <input type="range" min={0} max={100} step={5} disabled={readOnly} value={Math.round(doc.settings.target * 100)} onChange={(e) => update((d) => { d.settings.target = parseInt(e.target.value) / 100 }, 'target')} />
          <div className="dial"><span>Strangers</span><b>{Math.round(doc.settings.target * 100)}%</b><span>Friends</span></div>
        </label>
        {run.running ? (
          <>
            <button className="btn danger big" onClick={stopGenerate}>■ Stop</button>
            <div className="bar"><i style={{ width: `${((run.index + run.progress) / Math.max(1, run.total)) * 100}%` }} /></div>
            <p className="small muted">Making arrangement {run.index + 1} of {run.total}…</p>
          </>
        ) : (
          <button className="btn primary big" disabled={tooFew || doc.guests.length === 0} onClick={() => void generate()}>✦ {doc.arrangements.length ? 'Generate more arrangements' : 'Generate seating arrangements'}</button>
        )}
        {tooFew && <div className="alert">There are only {current.seats.length} chairs for {doc.guests.length} guests. Add more on the Floor plan step.</div>}
        {run.error && <div className="alert">{run.error}</div>}
        <button className="link" onClick={() => setStep('floor')}>✎ Edit the floor plan</button>
      </Section>

      {doc.arrangements.length > 0 && (
        <Section title="Your arrangements" aside={
          <span className="seg">
            <button className={rank === 'score' ? 'on' : ''} onClick={() => set({ rank: 'score' })}>Best first</button>
            <button className={rank === 'time' ? 'on' : ''} onClick={() => set({ rank: 'time' })}>Newest first</button>
          </span>
        }>
          <ul className="arrs">
            {list.map((a) => {
              const shown = arr?.id === a.id && !run.running
              const isCurrent = doc.currentId === a.id
              return (
                <li key={a.id} className={shown ? 'on' : ''} onClick={() => set({ viewId: a.id })}>
                  <div className="arr-title">
                    <b>Option {numbering.get(a.id)}</b>
                    {isCurrent && <span className="badge gold">★ Chosen</span>}
                    {a.topo !== current.topo && <span className="badge" title="Made for a different floor plan">older plan</span>}
                    <span className="grow" />
                    <span className="score">{a.score}</span>
                  </div>
                  <div className="scorebar"><i style={{ width: `${a.score}%` }} /></div>
                  {shown && (
                    <div className="row">
                      {!isCurrent && <button className="btn primary" onClick={(e) => { e.stopPropagation(); updateResult((d) => { d.currentId = a.id }) }}>Choose this one</button>}
                      <button className="link danger-link" onClick={(e) => { e.stopPropagation(); updateResult((d) => { d.arrangements = d.arrangements.filter((x) => x.id !== a.id); if (d.currentId === a.id) d.currentId = null }); set({ viewId: null }) }}>Delete</button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          {arr && v.mismatch && (
            <div className="alert warn">
              This arrangement was made for a different floor plan, so that older plan is shown. It can't be mapped onto your current one.
              {!readOnly && <button className="btn" onClick={() => restorePlan(arr)}>Go back to that floor plan</button>}
            </div>
          )}
          {arr && v.stale && <div className="alert warn">The guest list has changed since this arrangement was made. Generate new arrangements to include everyone.</div>}
        </Section>
      )}

      {arr && (
        <Section title="This arrangement">
          <div className="stats">
            <div><b>{arr.score}</b><span>score out of 100</span></div>
            <div><b>{Math.round(stats.meanFraction * 100)}%</b><span>of nearby guests are known on average</span></div>
            {stats.couplesTotal > 0 && <div><b>{stats.couplesTogether}/{stats.couplesTotal}</b><span>couples together</span></div>}
            {stats.familiesTotal > 0 && <div><b>{stats.familiesTogether}/{stats.familiesTotal}</b><span>children next to a parent</span></div>}
          </div>
          <details className="advanced">
            <summary>Look closer</summary>
            <div className="stack">
              <Field2 label="Colour guests by">
                <select value={colorBy} onChange={(e) => set({ colorBy: e.target.value })}>
                  <option value="group">Group</option>
                  <option value="fit">How well they fit what you asked for</option>
                  {doc.labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </Field2>
              {catLabels.length > 0 && (
                <Field2 label="Highlight">
                  <div className="row">
                    <select value={highlight?.labelId ?? ''} onChange={(e) => set({ highlight: e.target.value ? { labelId: e.target.value, value: '' } : null })}>
                      <option value="">Nobody in particular</option>
                      {catLabels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                    </select>
                    {highlight && (
                      <select value={highlight.value} onChange={(e) => set({ highlight: { labelId: highlight.labelId, value: e.target.value } })}>
                        <option value="">choose…</option>
                        {hlValues.map((x) => <option key={x} value={x}>{x}</option>)}
                      </select>
                    )}
                  </div>
                </Field2>
              )}
              <div className="row checks">
                <label><input type="checkbox" checked={showCouples} onChange={(e) => set({ showCouples: e.target.checked })} /> Show couples</label>
                <label><input type="checkbox" checked={showFamilies} onChange={(e) => set({ showFamilies: e.target.checked })} /> Show parents and children</label>
                <label><input type="checkbox" checked={showEarshot} onChange={(e) => set({ showEarshot: e.target.checked })} /> Show who can hear whom on hover</label>
              </div>
              {!readOnly && !v.mismatch && <p className="hint">You can also drag guests onto other seats to swap them.</p>}
            </div>
          </details>
        </Section>
      )}
    </div>
  )
}

function Field2({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="field"><span>{label}</span>{children}</div>
}
