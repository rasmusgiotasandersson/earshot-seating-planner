//! Compiled problem plus the energy function.
//!
//! Energy is a sum of per-seat terms, so a move only needs the terms of the seats it touches and of
//! their neighbours re-evaluated.

use crate::problem::{Kind, Problem, Scope, Values};

pub const NONE: usize = usize::MAX;
/// Cost of leaving a guest's potential earshot seats empty.
const EMPTY_EARSHOT_PENALTY: f64 = 1.0;
/// Cost of uneven guest counts across table clusters.
const TABLE_BALANCE_PENALTY: f64 = 12.0;

pub struct CRule {
    pub kind: Kind,
    pub weight: f64,
    pub scope: Scope,
    pub values: Values,
    pub range: f64,
}

pub struct Model {
    /// Seat count; persons are 0..s, those >= n are empty seats' stand-ins.
    pub s: usize,
    pub n: usize,
    knows: Vec<bool>,
    pub near: Vec<Vec<(usize, f64)>>,
    pub mates: Vec<Vec<usize>>,
    pub table_seats: Vec<Vec<usize>>,
    pub seat_table: Vec<usize>,
    pub links: Vec<(usize, usize)>,
    pub link_set: Vec<Vec<usize>>,
    pub partner: Vec<usize>,
    pub allowed: Vec<Option<Vec<bool>>>,
    pub allowed_count: Vec<usize>,
    target: f64,
    seat_target: Vec<Option<f64>>,
    person_target: Vec<Option<f64>>,
    pub rules: Vec<CRule>,
    kw: f64,
    pub has_table_rule: bool,
    /// Allowed parents per child (empty = no requirement).
    pub req_parents: Vec<Vec<usize>>,
    /// Children who depend on this person being next to them.
    pub dependents: Vec<Vec<usize>>,
    family_weight: f64,
}

#[derive(Clone)]
pub struct State {
    pub person_at: Vec<usize>,
    pub seat_of: Vec<usize>,
}

impl Model {
    pub fn new(p: &Problem) -> Result<Model, String> {
        let (s, n) = (p.num_seats, p.num_people);
        if n > s {
            return Err(format!("{n} guests but only {s} seats"));
        }
        let mut knows = vec![false; n * n];
        for (a, list) in p.knows.iter().enumerate() {
            for &b in list {
                if a >= n || b >= n {
                    return Err("knows: person index out of range".into());
                }
                knows[a * n + b] = true;
                knows[b * n + a] = true;
            }
        }
        let mut near = vec![Vec::new(); s];
        for &(a, b, w) in &p.near {
            if a >= s || b >= s {
                return Err("near: seat index out of range".into());
            }
            if a != b {
                near[a].push((b, w));
                near[b].push((a, w));
            }
        }
        let mut link_set = vec![Vec::new(); s];
        for &(a, b) in &p.links {
            if a >= s || b >= s {
                return Err("links: seat index out of range".into());
            }
            link_set[a].push(b);
            link_set[b].push(a);
        }
        let mut partner = vec![NONE; s];
        for &(a, b) in &p.couples {
            if a >= n || b >= n || a == b {
                return Err("couples: bad person index".into());
            }
            if partner[a] != NONE || partner[b] != NONE {
                return Err("a person is in two couples".into());
            }
            partner[a] = b;
            partner[b] = a;
        }
        let mut mates = vec![Vec::new(); s];
        let mut table_seats = Vec::new();
        let mut seat_table = vec![NONE; s];
        if !p.table_of.is_empty() {
            if p.table_of.len() != s {
                return Err("table_of must have one entry per seat".into());
            }
            let mut table_ids = p.table_of.clone();
            table_ids.sort_unstable();
            table_ids.dedup();
            table_seats.resize_with(table_ids.len(), Vec::new);
            for (seat, &id) in p.table_of.iter().enumerate() {
                let table = table_ids.binary_search(&id).expect("table id came from table_of");
                seat_table[seat] = table;
                table_seats[table].push(seat);
            }
            for seats in &table_seats {
                for &i in seats {
                    mates[i].extend(seats.iter().copied().filter(|&j| j != i));
                }
            }
        }
        let mut allowed = vec![None; s];
        let mut allowed_count = vec![s; s];
        for (i, a) in p.allowed.iter().enumerate().take(n) {
            if let Some(list) = a {
                let mut mask = vec![false; s];
                for &x in list {
                    if x < s {
                        mask[x] = true;
                    }
                }
                allowed_count[i] = mask.iter().filter(|b| **b).count();
                allowed[i] = Some(mask);
            }
        }
        let mut rules = Vec::new();
        for r in &p.rules {
            let (len, range) = match &r.values {
                Values::Cat { v } => (v.len(), 1.0),
                Values::Num { v } => {
                    let vals: Vec<f64> = v.iter().flatten().copied().collect();
                    let (lo, hi) = vals.iter().fold((f64::MAX, f64::MIN), |(l, h), &x| (l.min(x), h.max(x)));
                    (v.len(), if hi > lo { hi - lo } else { 1.0 })
                }
            };
            if len < n {
                return Err("rule values shorter than the guest list".into());
            }
            rules.push(CRule { kind: r.kind, weight: r.weight, scope: r.scope, values: r.values.clone(), range });
        }
        let has_table_rule = rules.iter().any(|r| r.scope == Scope::Table);
        let mut req_parents = vec![Vec::new(); s];
        let mut dependents = vec![Vec::new(); s];
        for r in &p.requirements {
            if r.child >= n || r.parents.iter().any(|&x| x >= n) {
                return Err("requirements: person index out of range".into());
            }
            req_parents[r.child] = r.parents.clone();
            for &par in &r.parents {
                dependents[par].push(r.child);
            }
        }
        Ok(Model {
            s,
            n,
            knows,
            near,
            mates,
            table_seats,
            seat_table,
            links: p.links.clone(),
            link_set,
            partner,
            allowed,
            allowed_count,
            target: p.target,
            seat_target: p.seat_target.clone(),
            person_target: p.person_target.clone(),
            rules,
            kw: p.knowledge_weight,
            has_table_rule,
            req_parents,
            dependents,
            family_weight: p.family_weight,
        })
    }

    #[inline]
    pub fn may_sit(&self, person: usize, seat: usize) -> bool {
        match self.allowed.get(person) {
            Some(Some(mask)) => mask[seat],
            _ => true,
        }
    }

    pub fn target_for(&self, person: usize, seat: usize) -> f64 {
        if let Some(Some(t)) = self.person_target.get(person) {
            return *t;
        }
        if let Some(Some(t)) = self.seat_target.get(seat) {
            return *t;
        }
        self.target
    }

    pub fn knows(&self, a: usize, b: usize) -> bool {
        a < self.n && b < self.n && self.knows[a * self.n + b]
    }

    fn pen(&self, r: &CRule, a: usize, b: usize) -> f64 {
        match &r.values {
            Values::Cat { v } => {
                if v[a] < 0 || v[b] < 0 {
                    return 0.0;
                }
                let same = v[a] == v[b];
                match r.kind {
                    Kind::Distribute => same as u8 as f64,
                    Kind::Match => !same as u8 as f64,
                }
            }
            Values::Num { v } => match (v[a], v[b]) {
                (Some(x), Some(y)) => {
                    let d = ((x - y).abs() / r.range).min(1.0);
                    match r.kind {
                        Kind::Distribute => 1.0 - d,
                        Kind::Match => d,
                    }
                }
                _ => 0.0,
            },
        }
    }

    /// Known fraction among people within earshot, or None if nobody is.
    pub fn known_fraction(&self, st: &State, seat: usize) -> Option<f64> {
        let p = st.person_at[seat];
        if p >= self.n {
            return None;
        }
        let (mut tot, mut kn) = (0.0, 0.0);
        for &(j, w) in &self.near[seat] {
            let q = st.person_at[j];
            if q >= self.n {
                continue;
            }
            tot += w;
            if self.knows[p * self.n + q] {
                kn += w;
            }
        }
        if tot > 0.0 {
            Some(kn / tot)
        } else {
            None
        }
    }

    /// Is the child at `seat` linked to a seat holding one of its parents?
    pub fn family_met(&self, st: &State, seat: usize) -> bool {
        let p = st.person_at[seat];
        self.link_set[seat].iter().any(|&j| self.req_parents[p].contains(&st.person_at[j]))
    }

    /// Per-seat energy split into (knowledge, one entry per rule).
    pub fn seat_parts(&self, st: &State, seat: usize, rules_out: &mut [f64]) -> f64 {
        let p = st.person_at[seat];
        if p >= self.n {
            return 0.0;
        }
        let mut know = match self.known_fraction(st, seat) {
            Some(f) => {
                let d = f - self.target_for(p, seat);
                self.kw * d * d
            }
            None => 0.0,
        };
        if !self.req_parents[p].is_empty() && !self.family_met(st, seat) {
            know += self.family_weight;
        }
        for (ri, r) in self.rules.iter().enumerate() {
            let mut acc = 0.0;
            let mut tot = 0.0;
            match r.scope {
                Scope::Near => {
                    for &(j, w) in &self.near[seat] {
                        let q = st.person_at[j];
                        if q >= self.n {
                            continue;
                        }
                        tot += w;
                        acc += w * self.pen(r, p, q);
                    }
                }
                Scope::Table => {
                    for &j in &self.mates[seat] {
                        let q = st.person_at[j];
                        if q >= self.n {
                            continue;
                        }
                        tot += 1.0;
                        acc += self.pen(r, p, q);
                    }
                }
            }
            if tot > 0.0 {
                rules_out[ri] += r.weight * acc / tot;
            }
        }
        know
    }

    pub fn seat_term(&self, st: &State, seat: usize) -> f64 {
        let mut buf = [0.0f64; 16];
        if self.rules.len() <= 16 {
            let k = self.seat_parts(st, seat, &mut buf[..self.rules.len()]);
            return k + self.empty_earshot_term(st, seat) + self.table_balance_term(st, seat) + buf[..self.rules.len()].iter().sum::<f64>();
        }
        let mut v = vec![0.0; self.rules.len()];
        let k = self.seat_parts(st, seat, &mut v);
        k + self.empty_earshot_term(st, seat) + self.table_balance_term(st, seat) + v.iter().sum::<f64>()
    }

    /// Penalize missing earshot capacity, more strongly when several potential neighbors are absent.
    pub fn empty_earshot_term(&self, st: &State, seat: usize) -> f64 {
        let mut total = 0.0;
        let mut empty = 0.0;
        for &(neighbor, weight) in &self.near[seat] {
            total += weight;
            if st.person_at[neighbor] >= self.n {
                empty += weight;
            }
        }
        if total == 0.0 {
            return 0.0;
        }
        let missing_fraction = empty / total;
        if st.person_at[seat] >= self.n {
            // Empty chairs beside one another concentrate the lost earshot capacity.
            EMPTY_EARSHOT_PENALTY * missing_fraction * missing_fraction
        } else {
            EMPTY_EARSHOT_PENALTY * (missing_fraction + missing_fraction * missing_fraction)
        }
    }

    /// Penalize table clusters whose guest count differs from their proportional share.
    pub fn table_balance_term(&self, st: &State, seat: usize) -> f64 {
        let table = self.seat_table[seat];
        if table == NONE || self.s == 0 {
            return 0.0;
        }
        let seats = &self.table_seats[table];
        let occupied = seats.iter().filter(|&&i| st.person_at[i] < self.n).count() as f64;
        let expected = self.n as f64 * seats.len() as f64 / self.s as f64;
        let diff = occupied - expected;
        TABLE_BALANCE_PENALTY * diff * diff / seats.len() as f64
    }

    pub fn energy(&self, st: &State) -> f64 {
        (0..self.s).map(|i| self.seat_term(st, i)).sum()
    }
}
