/// <reference lib="webworker" />
import init, { Optimizer, evaluate } from '../engine-pkg/seating_engine.js'

export interface OptimizeJob {
  type: 'optimize'
  id: number
  problem: string
  start: number[] | null
  seed: number
  steps: number
  t0: number
  t1: number
}
export type ToWorker = OptimizeJob | { type: 'stop' } | { type: 'evaluate'; id: number; problem: string; assignment: number[] }
export type FromWorker =
  | { type: 'evaluated'; id: number; report: string }
  | { type: 'progress'; id: number; report: string; progress: number; temperature: number; energy: number; best: number; acceptance: number; done: boolean }
  | { type: 'error'; id: number; message: string }

const ready = init()
let current: { id: number; cancelled: boolean } | null = null

const post = (m: FromWorker) => (self as DedicatedWorkerGlobalScope).postMessage(m)

self.onmessage = async (ev: MessageEvent<ToWorker>) => {
  const msg = ev.data
  await ready
  if (msg.type === 'stop') {
    if (current) current.cancelled = true
    return
  }
  if (msg.type === 'evaluate') {
    try {
      post({ type: 'evaluated', id: msg.id, report: evaluate(msg.problem, Int32Array.from(msg.assignment)) })
    } catch (e) {
      post({ type: 'error', id: msg.id, message: String(e) })
    }
    return
  }
  if (current) current.cancelled = true
  const job = { id: msg.id, cancelled: false }
  current = job
  let opt: Optimizer
  try {
    opt = new Optimizer(msg.problem, msg.seed, msg.start ? Int32Array.from(msg.start) : undefined)
  } catch (e) {
    post({ type: 'error', id: msg.id, message: String(e) })
    return
  }
  opt.configure(msg.steps, msg.t0, msg.t1)
  let chunk = 2000
  let lastPost = 0
  const tick = () => {
    if (job.cancelled) {
      post({ type: 'progress', id: job.id, report: opt.report(true), progress: opt.progress(), temperature: opt.temperature(), energy: opt.energy(), best: opt.best_energy(), acceptance: opt.acceptance(), done: true })
      opt.free()
      return
    }
    const t = performance.now()
    opt.run(chunk)
    const dt = performance.now() - t
    chunk = Math.max(200, Math.min(200000, Math.round(chunk * (14 / Math.max(dt, 1)))))
    const done = opt.progress() >= 1
    const now = performance.now()
    if (done || now - lastPost > 90) {
      lastPost = now
      post({ type: 'progress', id: job.id, report: opt.report(true), progress: opt.progress(), temperature: opt.temperature(), energy: opt.energy(), best: opt.best_energy(), acceptance: opt.acceptance(), done })
    }
    if (done) {
      opt.free()
      if (current === job) current = null
      return
    }
    setTimeout(tick, 0)
  }
  tick()
}
