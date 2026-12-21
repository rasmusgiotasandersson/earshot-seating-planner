import type { Doc, EventMeta } from './types'

// Events saved to a file and loaded back, so they survive clearing the browser's data and can move between computers.
export const FILE_KIND = 'earshot-events'
const FILE_VERSION = 1

interface FileEvent { title: string; step: EventMeta['step']; doc: Doc }

/** The events (never the read-only example) as the text of a file. */
export function exportEvents(events: EventMeta[], docs: Record<string, Doc>): string {
  const list: FileEvent[] = events.filter((e) => !e.example && docs[e.id]).map((e) => ({ title: e.title, step: e.step, doc: docs[e.id] }))
  return JSON.stringify({ kind: FILE_KIND, version: FILE_VERSION, saved: new Date().toISOString(), events: list }, null, 1)
}

/** The events in a file's text, or an error message in plain words. */
export function parseEvents(text: string): { events: FileEvent[] } | { error: string } {
  let data: any
  try { data = JSON.parse(text) } catch { return { error: 'This is not an Earshot file.' } }
  if (data?.kind !== FILE_KIND || !Array.isArray(data.events)) return { error: 'This is not an Earshot file.' }
  if (data.version > FILE_VERSION) return { error: 'This file was saved by a newer version of the app. Update the page and try again.' }
  const events = data.events.filter((e: any) => e && typeof e.title === 'string' && e.doc && Array.isArray(e.doc.guests) && Array.isArray(e.doc.tables))
  if (!events.length) return { error: 'There are no events in this file.' }
  return { events }
}
