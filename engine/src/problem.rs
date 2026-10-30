//! The wire format. The frontend resolves groups, exceptions, labels and geometry into these plain
//! graphs and arrays; the engine optimises over them and knows nothing else.

use serde::Deserialize;

#[derive(Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum Kind {
    /// Neighbours should differ in this label.
    Distribute,
    /// Neighbours should be alike in this label.
    Match,
}

#[derive(Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum Scope {
    /// Only people within earshot of each other.
    Near,
    /// Everyone at the same table.
    Table,
}

#[derive(Deserialize, Clone, Debug)]
#[serde(tag = "type", rename_all = "lowercase")]
pub enum Values {
    /// Category index per person, negative = no value.
    Cat { v: Vec<i32> },
    /// Number per person, null = no value.
    Num { v: Vec<Option<f64>> },
}

#[derive(Deserialize, Clone, Debug)]
pub struct Rule {
    pub kind: Kind,
    #[serde(default = "one")]
    pub weight: f64,
    #[serde(default = "near")]
    pub scope: Scope,
    pub values: Values,
}

fn one() -> f64 {
    1.0
}
fn near() -> Scope {
    Scope::Near
}
fn half() -> f64 {
    0.5
}

/// A child who must sit next to (linked to) one of the listed parents.
#[derive(Deserialize, Clone, Debug)]
pub struct Requirement {
    pub child: usize,
    pub parents: Vec<usize>,
}

fn four() -> f64 {
    4.0
}

#[derive(Deserialize, Clone, Debug)]
pub struct Problem {
    /// Number of seats. Seats beyond the guest count stay empty.
    pub num_seats: usize,
    /// Number of real guests, indexed 0..num_people.
    pub num_people: usize,
    /// Who knows whom: `knows[p]` lists the people p knows (made symmetric on load).
    #[serde(default)]
    pub knows: Vec<Vec<usize>>,
    /// Earshot graph over seats: (seat, seat, weight in 0..1].
    #[serde(default)]
    pub near: Vec<(usize, usize, f64)>,
    /// Seat pairs where a couple may sit ("neighbour link").
    #[serde(default)]
    pub links: Vec<(usize, usize)>,
    /// Table (cluster) index per seat, used by table-scoped rules.
    #[serde(default)]
    pub table_of: Vec<usize>,
    /// Couples kept together on a link.
    #[serde(default)]
    pub couples: Vec<(usize, usize)>,
    /// Per person: seats they may take. Null/missing = anywhere. One seat = pinned.
    #[serde(default)]
    pub allowed: Vec<Option<Vec<usize>>>,
    /// Default share of the people within earshot that a person should know.
    #[serde(default = "half")]
    pub target: f64,
    #[serde(default)]
    pub seat_target: Vec<Option<f64>>,
    #[serde(default)]
    pub person_target: Vec<Option<f64>>,
    #[serde(default)]
    pub rules: Vec<Rule>,
    /// Children that must sit next to a parent; violations cost `family_weight` each.
    #[serde(default)]
    pub requirements: Vec<Requirement>,
    #[serde(default = "four")]
    pub family_weight: f64,
    /// Weight of the "know the right share of neighbours" term.
    #[serde(default = "one")]
    pub knowledge_weight: f64,
}
