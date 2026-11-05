use seating_engine::anneal::Annealer;
use seating_engine::problem::Problem;

/// `tables` round tables of `size` seats; everyone at a table can hear everyone, ring neighbours may be couples.
fn problem(groups: &[usize], tables: usize, size: usize, target: f64) -> Problem {
    let n: usize = groups.iter().sum();
    let s = tables * size;
    let mut knows = vec![Vec::new(); n];
    let mut start = 0;
    for &g in groups {
        for a in start..start + g {
            for b in a + 1..start + g {
                knows[a].push(b);
            }
        }
        start += g;
    }
    let mut near = Vec::new();
    let mut links = Vec::new();
    let mut table_of = vec![0; s];
    for t in 0..tables {
        for i in 0..size {
            table_of[t * size + i] = t;
            links.push((t * size + i, t * size + (i + 1) % size));
            for j in i + 1..size {
                near.push((t * size + i, t * size + j, 1.0));
            }
        }
    }
    serde_json::from_value(serde_json::json!({
        "num_seats": s, "num_people": n, "knows": knows, "near": near, "links": links,
        "table_of": table_of, "target": target,
    }))
    .unwrap()
}

fn run(p: &Problem, seed: u64) -> Annealer {
    let mut a = Annealer::new(p, seed, None).unwrap();
    a.total_steps = 60_000;
    a.run(60_000);
    a
}

#[test]
fn optimising_lowers_energy() {
    let p = problem(&[8, 8, 8, 8], 4, 8, 0.5);
    let a0 = Annealer::new(&p, 3, None).unwrap();
    let a = run(&p, 3);
    assert!(a.best_energy < a0.energy * 0.3, "{} vs {}", a.best_energy, a0.energy);
    let r = a.report(&a.best);
    assert!((r.mean_fraction - 0.5).abs() < 0.1, "mean {}", r.mean_fraction);
}

#[test]
fn target_extremes() {
    let all = run(&problem(&[8, 8, 8, 8], 4, 8, 1.0), 1);
    assert!(all.report(&all.best).mean_fraction > 0.95);
    let none = run(&problem(&[8, 8, 8, 8], 8, 4, 0.0), 1);
    assert!(none.report(&none.best).mean_fraction < 0.05);
}

#[test]
fn couples_stay_linked_and_pins_hold() {
    let mut p = problem(&[6, 6, 6, 6], 4, 7, 0.5);
    p.couples = vec![(0, 6), (1, 12), (7, 18)];
    p.allowed = vec![None; 24];
    p.allowed[5] = Some(vec![20]); // pinned
    p.allowed[23] = Some(vec![0, 1, 2, 3, 4, 5, 6]); // reserved for table 0
    let a = run(&p, 9);
    let r = a.report(&a.best);
    assert_eq!(r.couples_together, 3);
    assert_eq!(r.assignment[5], 20);
    assert!(r.assignment[23] < 7);
    let mut seats = r.assignment.clone();
    seats.sort();
    seats.dedup();
    assert_eq!(seats.len(), 24, "no seat used twice");
}

#[test]
fn distribute_rule_spreads_a_label() {
    let mut p = problem(&[8, 8], 4, 4, 0.5);
    let v: Vec<i32> = (0..16).map(|i| (i % 2) as i32).collect();
    p.rules = serde_json::from_value(serde_json::json!([{
        "kind": "distribute", "weight": 3.0, "scope": "table", "values": {"type": "cat", "v": v}
    }]))
    .unwrap();
    let a = run(&p, 5);
    let r = a.report(&a.best);
    // 4 per table split 2/2 gives 16 seats x 3.0 x 1/3; all-alike tables would give 48
    assert!(r.rules[0] < 20.0, "rule energy {}", r.rules[0]);
}

#[test]
fn infeasible_constraints_are_reported() {
    let mut p = problem(&[4], 1, 4, 0.5);
    p.allowed = vec![Some(vec![0]), Some(vec![0]), None, None];
    assert!(Annealer::new(&p, 1, None).is_err());
}

#[test]
fn evaluate_handles_unseated_guests() {
    let p = problem(&[3, 3], 1, 8, 0.5);
    let r = Annealer::evaluate(&p, &[0, 1, 2, -1, -1, -1]).unwrap();
    assert_eq!(r.assignment[3], -1);
    assert!((r.mean_fraction - 1.0).abs() < 1e-9);
}

#[test]
fn empty_seats_are_balanced_across_tables() {
    let p = problem(&[12], 4, 4, 0.5);
    let balanced: Vec<i32> = (0..4).flat_map(|t| (0..3).map(move |s| (t * 4 + s) as i32)).collect();
    let clustered: Vec<i32> = (0..12).collect();
    let balanced = Annealer::evaluate(&p, &balanced).unwrap();
    let clustered = Annealer::evaluate(&p, &clustered).unwrap();
    assert!(balanced.table_balance_penalty < clustered.table_balance_penalty);
    assert!(clustered.empty_earshot_penalty > 0.0, "empty chairs should count other empty chairs in earshot");
    assert!(balanced.energy < clustered.energy, "{} vs {}", balanced.energy, clustered.energy);
}

#[test]
fn optimiser_does_not_leave_a_nearly_empty_table() {
    let p = problem(&[12], 4, 4, 0.5);
    let a = run(&p, 42);
    let mut occupied = vec![0; 4];
    for &seat in &a.best.seat_of[..12] {
        occupied[seat / 4] += 1;
    }
    let min = *occupied.iter().min().unwrap();
    let max = *occupied.iter().max().unwrap();
    assert!(max - min <= 1, "guest counts by table: {occupied:?}");
}

#[test]
fn children_sit_next_to_a_parent() {
    let mut p = problem(&[6, 6, 6, 6], 4, 7, 0.5);
    // person 0 is a parent in couple (0, 6); child 12 must sit next to 0 or 6; child 18 next to 1 (a single)
    p.couples = vec![(0, 6)];
    p.requirements = serde_json::from_value(serde_json::json!([
        {"child": 12, "parents": [0, 6]}, {"child": 18, "parents": [1]}, {"child": 13, "parents": [0]}
    ])).unwrap();
    let a = run(&p, 4);
    let r = a.report(&a.best);
    assert_eq!(r.family_total, 3);
    assert_eq!(r.family_met, 3, "all children next to a parent");
    assert_eq!(r.couples_together, 1);
}
