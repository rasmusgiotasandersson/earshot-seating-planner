//! Seating optimiser: Metropolis annealing over a knows-graph and an earshot-graph.
//! Native API in `anneal`; the `wasm-bindgen` wrapper below is what the web app calls.

pub mod anneal;
pub mod model;
pub mod problem;

use anneal::Annealer;
use problem::Problem;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub struct Optimizer {
    a: Annealer,
}

fn parse(json: &str) -> Result<Problem, JsValue> {
    serde_json::from_str(json).map_err(|e| JsValue::from_str(&format!("bad problem: {e}")))
}

#[wasm_bindgen]
impl Optimizer {
    /// `start` is an optional seat-per-guest array (negative = unplaced) to begin from.
    #[wasm_bindgen(constructor)]
    pub fn new(problem_json: &str, seed: u32, start: Option<Vec<i32>>) -> Result<Optimizer, JsValue> {
        let p = parse(problem_json)?;
        let start: Option<Vec<usize>> = start.and_then(|v| v.iter().map(|&x| usize::try_from(x).ok()).collect());
        let a = Annealer::new(&p, seed as u64, start.as_deref()).map_err(|e| JsValue::from_str(&e))?;
        Ok(Optimizer { a })
    }

    /// Set the annealing schedule: geometric cooling from t0 to t1 over `total_steps`.
    pub fn configure(&mut self, total_steps: f64, t0: f64, t1: f64) {
        self.a.total_steps = total_steps as u64;
        self.a.t0 = t0;
        self.a.t1 = t1;
    }

    pub fn run(&mut self, steps: u32) {
        self.a.run(steps as u64);
    }

    pub fn progress(&self) -> f64 {
        (self.a.steps_done as f64 / self.a.total_steps.max(1) as f64).min(1.0)
    }
    pub fn temperature(&self) -> f64 {
        self.a.temperature()
    }
    pub fn energy(&self) -> f64 {
        self.a.energy
    }
    pub fn best_energy(&self) -> f64 {
        self.a.best_energy
    }
    pub fn acceptance(&self) -> f64 {
        if self.a.tried == 0 {
            0.0
        } else {
            self.a.accepted as f64 / self.a.tried as f64
        }
    }

    /// JSON report (assignment, energy parts, per-seat known fraction) for the best or current state.
    pub fn report(&self, best: bool) -> String {
        let r = self.a.report(if best { &self.a.best } else { &self.a.st });
        serde_json::to_string(&r).unwrap()
    }
}

/// Score an arbitrary assignment (seat per guest, negative = unseated), e.g. after manual edits.
#[wasm_bindgen]
pub fn evaluate(problem_json: &str, assignment: Vec<i32>) -> Result<String, JsValue> {
    let p = parse(problem_json)?;
    let r = Annealer::evaluate(&p, &assignment).map_err(|e| JsValue::from_str(&e))?;
    Ok(serde_json::to_string(&r).unwrap())
}
