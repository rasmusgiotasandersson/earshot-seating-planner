//! Metropolis simulated annealing over seat assignments.
//!
//! Units that move: a single guest (swaps with a single guest or an empty seat) or a couple (moves
//! onto a neighbour link, displacing whoever sits there; displaced singles take the couple's old
//! seats, a displaced couple takes the old link). Couples are never split.

use crate::model::{Model, State, NONE};
use crate::problem::Problem;
use serde::Serialize;

pub struct Rng(u64);

impl Rng {
    pub fn new(seed: u64) -> Rng {
        Rng(seed.wrapping_mul(0x9E3779B97F4A7C15) ^ 0xD1B54A32D192ED03)
    }
    #[inline]
    pub fn next(&mut self) -> u64 {
        // splitmix64
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }
    #[inline]
    pub fn below(&mut self, n: usize) -> usize {
        (self.next() % n as u64) as usize
    }
    #[inline]
    pub fn unit(&mut self) -> f64 {
        (self.next() >> 11) as f64 / (1u64 << 53) as f64
    }
    pub fn shuffle<T>(&mut self, v: &mut [T]) {
        for i in (1..v.len()).rev() {
            let j = self.below(i + 1);
            v.swap(i, j);
        }
    }
}

#[derive(Serialize)]
pub struct Report {
    pub energy: f64,
    pub knowledge: f64,
    pub empty_earshot_penalty: f64,
    pub table_balance_penalty: f64,
    pub rules: Vec<f64>,
    /// Known fraction per seat, -1 where the seat is empty or has nobody in earshot.
    pub seat_fraction: Vec<f64>,
    /// Mean |known fraction - target| over seated guests with someone in earshot.
    pub mean_deviation: f64,
    pub mean_fraction: f64,
    pub couples_together: usize,
    pub couples_total: usize,
    pub family_met: usize,
    pub family_total: usize,
    /// Seat per guest, -1 if unseated.
    pub assignment: Vec<i64>,
}

pub struct Annealer {
    pub m: Model,
    pub st: State,
    pub rng: Rng,
    pub energy: f64,
    pub best: State,
    pub best_energy: f64,
    movable: Vec<usize>,
    has_family: bool,
    children: Vec<usize>,
    stamp: Vec<u32>,
    epoch: u32,
    pub steps_done: u64,
    pub total_steps: u64,
    pub t0: f64,
    pub t1: f64,
    pub tried: u64,
    pub accepted: u64,
}

impl Annealer {
    pub fn new(problem: &Problem, seed: u64, start: Option<&[usize]>) -> Result<Annealer, String> {
        let m = Model::new(problem)?;
        let mut rng = Rng::new(seed);
        let st = match start.and_then(|s| Self::from_assignment(&m, s)) {
            Some(st) => st,
            None => Self::initial(&m, &mut rng)?,
        };
        let energy = m.energy(&st);
        let movable = (0..m.n)
            .filter(|&p| m.allowed_count[p] > 1 || (m.partner[p] != NONE && m.allowed_count[m.partner[p]] > 1))
            .collect();
        let children: Vec<usize> = (0..m.n).filter(|&p| !m.req_parents[p].is_empty()).collect();
        let has_family = !children.is_empty();
        let s = m.s;
        Ok(Annealer {
            best: st.clone(),
            best_energy: energy,
            m,
            st,
            rng,
            energy,
            movable,
            has_family,
            children,
            stamp: vec![0; s],
            epoch: 0,
            steps_done: 0,
            total_steps: 100_000,
            t0: 0.3,
            t1: 0.004,
            tried: 0,
            accepted: 0,
        })
    }

    fn from_assignment(m: &Model, seats: &[usize]) -> Option<State> {
        if seats.len() != m.n {
            return None;
        }
        let mut person_at = vec![NONE; m.s];
        let mut seat_of = vec![NONE; m.s];
        for (p, &seat) in seats.iter().enumerate() {
            if seat >= m.s || person_at[seat] != NONE || !m.may_sit(p, seat) {
                return None;
            }
            person_at[seat] = p;
            seat_of[p] = seat;
        }
        for p in 0..m.n {
            let q = m.partner[p];
            if q != NONE && !m.link_set[seat_of[p]].contains(&seat_of[q]) {
                return None;
            }
        }
        let mut free = (m.n..m.s).collect::<Vec<_>>().into_iter();
        for seat in 0..m.s {
            if person_at[seat] == NONE {
                let d = free.next()?;
                person_at[seat] = d;
                seat_of[d] = seat;
            }
        }
        Some(State { person_at, seat_of })
    }

    /// Random feasible start: couples on links, restricted singles by bipartite matching, rest random.
    fn initial(m: &Model, rng: &mut Rng) -> Result<State, String> {
        for _attempt in 0..200 {
            let mut taken = vec![false; m.s];
            let mut seat_of = vec![NONE; m.s];
            let mut ok = true;
            let mut couples: Vec<(usize, usize)> =
                (0..m.n).filter(|&p| m.partner[p] != NONE && p < m.partner[p]).map(|p| (p, m.partner[p])).collect();
            // most restricted couples first
            couples.sort_by_key(|&(a, b)| m.allowed_count[a].min(m.allowed_count[b]));
            for (a, b) in couples {
                let mut cand: Vec<(usize, usize)> = m
                    .links
                    .iter()
                    .flat_map(|&(u, v)| [(u, v), (v, u)])
                    .filter(|&(u, v)| !taken[u] && !taken[v] && m.may_sit(a, u) && m.may_sit(b, v))
                    .collect();
                if cand.is_empty() {
                    ok = false;
                    break;
                }
                let (u, v) = cand.swap_remove(rng.below(cand.len()));
                taken[u] = true;
                taken[v] = true;
                seat_of[a] = u;
                seat_of[b] = v;
            }
            if !ok {
                continue;
            }
            // singles: Kuhn matching for the restricted ones
            let singles: Vec<usize> = (0..m.n).filter(|&p| m.partner[p] == NONE).collect();
            let mut restricted: Vec<usize> = singles.iter().copied().filter(|&p| m.allowed[p].is_some()).collect();
            rng.shuffle(&mut restricted);
            restricted.sort_by_key(|&p| m.allowed_count[p]);
            let mut owner = vec![NONE; m.s]; // seat -> person
            for &p in &restricted {
                let mut seen = vec![false; m.s];
                if !Self::augment(m, p, &taken, &mut owner, &mut seen, rng) {
                    ok = false;
                    break;
                }
            }
            if !ok {
                continue;
            }
            for (seat, &p) in owner.iter().enumerate() {
                if p != NONE {
                    seat_of[p] = seat;
                    taken[seat] = true;
                }
            }
            let mut free_seats: Vec<usize> = (0..m.s).filter(|&i| !taken[i]).collect();
            rng.shuffle(&mut free_seats);
            let mut it = free_seats.into_iter();
            for p in singles.iter().copied().filter(|&p| m.allowed[p].is_none()).chain(m.n..m.s) {
                seat_of[p] = it.next().unwrap();
            }
            let mut person_at = vec![NONE; m.s];
            for (p, &seat) in seat_of.iter().enumerate() {
                person_at[seat] = p;
            }
            return Ok(State { person_at, seat_of });
        }
        Err("The constraints cannot all be satisfied: check pinned guests, reserved tables and couples.".into())
    }

    fn augment(m: &Model, p: usize, taken: &[bool], owner: &mut [usize], seen: &mut [bool], rng: &mut Rng) -> bool {
        let mut seats: Vec<usize> = (0..m.s).filter(|&s| !taken[s] && m.may_sit(p, s)).collect();
        rng.shuffle(&mut seats);
        for s in seats {
            if seen[s] {
                continue;
            }
            seen[s] = true;
            if owner[s] == NONE || Self::augment(m, owner[s], taken, owner, seen, rng) {
                owner[s] = p;
                return true;
            }
        }
        false
    }

    /// Propose a move as (person, new seat) pairs forming a permutation over the touched seats.
    fn propose(&mut self) -> Option<Vec<(usize, usize)>> {
        let mut mv = self.propose_core()?;
        if self.has_family {
            self.attach_children(&mut mv);
        }
        Some(mv)
    }

    /// Move a child next to one of its parents, swapping with whoever single sits there.
    fn repair_child(&mut self) -> Option<Vec<(usize, usize)>> {
        let m = &self.m;
        let c = self.children[self.rng.below(self.children.len())];
        let par = m.req_parents[c][self.rng.below(m.req_parents[c].len())];
        let links = &m.link_set[self.st.seat_of[par]];
        if links.is_empty() {
            return None;
        }
        let t = links[self.rng.below(links.len())];
        let q = self.st.person_at[t];
        let cs = self.st.seat_of[c];
        if q == c || m.partner[q] != NONE {
            return None;
        }
        if !m.may_sit(c, t) || !m.may_sit(q, cs) {
            return None;
        }
        Some(vec![(c, t), (q, cs)])
    }

    /// When parents move, bring their children along to a seat next to the parent's new seat.
    fn attach_children(&mut self, mv: &mut Vec<(usize, usize)>) {
        let base = mv.len();
        for i in 0..base {
            let (par, new_seat) = mv[i];
            for k in 0..self.m.dependents[par].len() {
                let c = self.m.dependents[par][k];
                if self.rng.below(10) < 3 || mv.iter().any(|&(x, _)| x == c) {
                    continue;
                }
                let links = &self.m.link_set[new_seat];
                if links.is_empty() {
                    continue;
                }
                let t = links[self.rng.below(links.len())];
                let q = self.st.person_at[t];
                let cs = self.st.seat_of[c];
                let busy = mv.iter().any(|&(x, s)| x == q || s == t || s == cs);
                if busy || self.m.partner[q] != NONE || !self.m.may_sit(c, t) || !self.m.may_sit(q, cs) {
                    continue;
                }
                // the seats being swapped must not be part of the parents' own move
                if mv.iter().any(|&(x, _)| self.st.seat_of[x] == t || self.st.seat_of[x] == cs) {
                    continue;
                }
                mv.push((c, t));
                mv.push((q, cs));
            }
        }
    }

    fn propose_core(&mut self) -> Option<Vec<(usize, usize)>> {
        if self.has_family && self.rng.below(6) == 0 {
            if let Some(mv) = self.repair_child() {
                return Some(mv);
            }
        }
        if self.movable.is_empty() {
            return None;
        }
        let m = &self.m;
        let st = &self.st;
        let p = self.movable[self.rng.below(self.movable.len())];
        let r = m.partner[p];
        if r == NONE {
            let t = self.rng.below(m.s);
            let q = st.person_at[t];
            if q == p || m.partner[q] != NONE {
                return None;
            }
            let ps = st.seat_of[p];
            if !m.may_sit(p, t) || !m.may_sit(q, ps) {
                return None;
            }
            return Some(vec![(p, t), (q, ps)]);
        }
        if m.links.is_empty() {
            return None;
        }
        let (mut u, mut v) = m.links[self.rng.below(m.links.len())];
        if self.rng.below(2) == 0 {
            std::mem::swap(&mut u, &mut v);
        }
        let (sp, sr) = (st.seat_of[p], st.seat_of[r]);
        if (u, v) == (sp, sr) {
            return None;
        }
        if !m.may_sit(p, u) || !m.may_sit(r, v) {
            return None;
        }
        let displaced: Vec<usize> = [st.person_at[u], st.person_at[v]].into_iter().filter(|&x| x != p && x != r).collect();
        let free: Vec<usize> = [sp, sr].into_iter().filter(|&x| x != u && x != v).collect();
        for &d in &displaced {
            let dp = m.partner[d];
            if dp != NONE && !displaced.contains(&dp) {
                return None;
            }
        }
        debug_assert_eq!(displaced.len(), free.len());
        let mut free = free;
        if free.len() == 2 && self.rng.below(2) == 0 {
            free.swap(0, 1);
        }
        let mut mv = vec![(p, u), (r, v)];
        for (d, f) in displaced.into_iter().zip(free) {
            if !m.may_sit(d, f) {
                return None;
            }
            mv.push((d, f));
        }
        Some(mv)
    }

    fn collect_affected(&mut self, seats: &[usize], out: &mut Vec<usize>) {
        self.epoch = self.epoch.wrapping_add(1);
        out.clear();
        let mut candidates = Vec::new();
        for &s in seats {
            candidates.push(s);
            for k in 0..self.m.near[s].len() {
                candidates.push(self.m.near[s][k].0);
            }
            let table = self.m.seat_table[s];
            if table != NONE {
                candidates.extend_from_slice(&self.m.table_seats[table]);
            }
            if self.m.has_table_rule {
                candidates.extend_from_slice(&self.m.mates[s]);
            }
        }
        for x in candidates {
            if self.stamp[x] != self.epoch {
                self.stamp[x] = self.epoch;
                out.push(x);
            }
        }
    }

    fn step(&mut self, temp: f64) {
        self.tried += 1;
        let mv = match self.propose() {
            Some(mv) => mv,
            None => return,
        };
        let mut touched: Vec<usize> = Vec::with_capacity(8);
        for &(p, t) in &mv {
            touched.push(self.st.seat_of[p]);
            touched.push(t);
            for &c in &self.m.dependents[p] {
                touched.push(self.st.seat_of[c]);
            }
        }
        let old: Vec<(usize, usize)> = mv.iter().map(|&(p, _)| (p, self.st.seat_of[p])).collect();
        let mut affected = Vec::with_capacity(32);
        self.collect_affected(&touched, &mut affected);
        let before: f64 = affected.iter().map(|&s| self.m.seat_term(&self.st, s)).sum();
        for &(p, t) in &mv {
            self.st.person_at[t] = p;
            self.st.seat_of[p] = t;
        }
        let after: f64 = affected.iter().map(|&s| self.m.seat_term(&self.st, s)).sum();
        let delta = after - before;
        if delta <= 0.0 || (temp > 0.0 && self.rng.unit() < (-delta / temp).exp()) {
            self.accepted += 1;
            self.energy += delta;
            if self.energy < self.best_energy - 1e-12 {
                self.best_energy = self.energy;
                self.best.person_at.copy_from_slice(&self.st.person_at);
                self.best.seat_of.copy_from_slice(&self.st.seat_of);
            }
        } else {
            for &(p, s) in &old {
                self.st.person_at[s] = p;
                self.st.seat_of[p] = s;
            }
        }
    }

    pub fn temperature(&self) -> f64 {
        let f = (self.steps_done as f64 / self.total_steps.max(1) as f64).min(1.0);
        self.t0 * (self.t1 / self.t0).powf(f)
    }

    pub fn run(&mut self, n: u64) {
        for _ in 0..n {
            let t = self.temperature();
            self.step(t);
            self.steps_done += 1;
        }
        // Remove accumulated floating point drift.
        self.energy = self.m.energy(&self.st);
        if self.energy < self.best_energy {
            self.best_energy = self.energy;
            self.best = self.st.clone();
        }
    }

    /// Score a possibly partial assignment (negative = unseated) without optimising.
    pub fn evaluate(problem: &Problem, assignment: &[i32]) -> Result<Report, String> {
        let a = Annealer::new(problem, 1, None).or_else(|_| {
            // Constraints may be unsatisfiable for a random start; scoring does not need one.
            let mut loose = problem.clone();
            loose.allowed = Vec::new();
            loose.couples = Vec::new();
            Annealer::new(&loose, 1, None)
        })?;
        let m = &a.m;
        let mut person_at = vec![m.n; m.s];
        let mut seat_of = vec![NONE; m.s];
        for (p, &x) in assignment.iter().enumerate().take(m.n) {
            if x >= 0 && (x as usize) < m.s && person_at[x as usize] == m.n {
                person_at[x as usize] = p;
                seat_of[p] = x as usize;
            }
        }
        Ok(a.report(&State { person_at, seat_of }))
    }

    pub fn report(&self, st: &State) -> Report {
        let m = &self.m;
        let mut rules = vec![0.0; m.rules.len()];
        let mut knowledge = 0.0;
        let mut empty_earshot_penalty = 0.0;
        let mut table_balance_penalty = 0.0;
        let mut seat_fraction = vec![-1.0; m.s];
        let (mut dev, mut frac, mut cnt) = (0.0, 0.0, 0usize);
        for seat in 0..m.s {
            knowledge += m.seat_parts(st, seat, &mut rules);
            empty_earshot_penalty += m.empty_earshot_term(st, seat);
            table_balance_penalty += m.table_balance_term(st, seat);
            if let Some(f) = m.known_fraction(st, seat) {
                seat_fraction[seat] = f;
                dev += (f - m.target_for(st.person_at[seat], seat)).abs();
                frac += f;
                cnt += 1;
            }
        }
        let mut together = 0;
        let mut total = 0;
        for p in 0..m.n {
            let q = m.partner[p];
            if q != NONE && p < q {
                total += 1;
                if st.seat_of[p] != NONE && st.seat_of[q] != NONE && m.link_set[st.seat_of[p]].contains(&st.seat_of[q]) {
                    together += 1;
                }
            }
        }
        let (mut family_met, mut family_total) = (0, 0);
        for p in 0..m.n {
            if !m.req_parents[p].is_empty() && st.seat_of[p] != NONE {
                family_total += 1;
                if m.family_met(st, st.seat_of[p]) {
                    family_met += 1;
                }
            }
        }
        Report {
            family_met,
            family_total,
            energy: knowledge + empty_earshot_penalty + table_balance_penalty + rules.iter().sum::<f64>(),
            knowledge,
            empty_earshot_penalty,
            table_balance_penalty,
            rules,
            seat_fraction,
            mean_deviation: if cnt > 0 { dev / cnt as f64 } else { 0.0 },
            mean_fraction: if cnt > 0 { frac / cnt as f64 } else { 0.0 },
            couples_together: together,
            couples_total: total,
            assignment: st.seat_of[..m.n].iter().map(|&x| if x == NONE { -1 } else { x as i64 }).collect(),
        }
    }
}
