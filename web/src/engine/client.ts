import type { FromWorker } from './worker'

export interface Report {
  energy: number
  knowledge: number
  empty_earshot_penalty: number
  table_balance_penalty: number
  rules: number[]
  seat_fraction: number[]
  mean_deviation: number
  mean_fraction: number
  couples_together: number
  couples_total: number
  family_met: number
  family_total: number
  assignment: number[]
}

export interface Progress {
  report: Report
  progress: number
  temperature: number
  energy: number
  best: number
  acceptance: number
  done: boolean
}

let worker: Worker | null = null
let nextId = 1
const listeners = new Map<number, (m: FromWorker) => void>()

function get(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (ev: MessageEvent<FromWorker>) => listeners.get(ev.data.id)?.(ev.data)
  }
  return worker
}

export function optimize(
  job: { problem: string; start: number[] | null; seed: number; steps: number; t0: number; t1: number },
  onProgress: (p: Progress) => void,
  onError: (m: string) => void,
): { stop: () => void } {
  const id = nextId++
  const w = get()
  listeners.set(id, (m) => {
    if (m.type === 'progress') {
      onProgress({ ...m, report: JSON.parse(m.report) })
      if (m.done) listeners.delete(id)
    } else if (m.type === 'error') {
      onError(m.message)
      listeners.delete(id)
    }
  })
  w.postMessage({ type: 'optimize', id, ...job })
  return { stop: () => w.postMessage({ type: 'stop' }) }
}

export function evaluate(problem: string, assignment: number[]): Promise<Report> {
  const id = nextId++
  const w = get()
  return new Promise((resolve, reject) => {
    listeners.set(id, (m) => {
      listeners.delete(id)
      if (m.type === 'evaluated') resolve(JSON.parse(m.report))
      else if (m.type === 'error') reject(new Error(m.message))
    })
    w.postMessage({ type: 'evaluate', id, problem, assignment })
  })
}
