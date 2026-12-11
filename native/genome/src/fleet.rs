//! Fleet-scale nearest-brand search.
//!
//! With thousands of apps, the generator's diversity term should only look at
//! each brand's closest neighbours (the apps it could be confused with), not
//! the whole fleet. This is the O(N^2) part, so it lives here and runs on
//! every core.

use serde::{Deserialize, Serialize};
use std::thread;

pub const DIMS: [&str; 8] = [
    "energy", "calm", "warmth", "minimalism", "density", "community", "premium", "playfulness",
];

#[derive(Deserialize)]
pub struct BrandIn {
    pub id: String,
    pub vector: std::collections::HashMap<String, f32>,
}

#[derive(Serialize, Clone)]
pub struct Neighbour {
    pub id: String,
    pub similarity: f32,
}

#[derive(Serialize)]
pub struct Row {
    pub id: String,
    pub neighbours: Vec<Neighbour>,
}

fn to_array(b: &BrandIn) -> [f32; 8] {
    let mut out = [0.5f32; 8];
    for (i, dim) in DIMS.iter().enumerate() {
        if let Some(v) = b.vector.get(*dim) {
            out[i] = v.clamp(0.0, 1.0);
        }
    }
    out
}

/// Same definition as the TypeScript engine: 1 - euclidean / sqrt(dims).
pub fn similarity(a: &[f32; 8], b: &[f32; 8]) -> f32 {
    let d2: f32 = a.iter().zip(b.iter()).map(|(x, y)| (x - y) * (x - y)).sum();
    1.0 - d2.sqrt() / (DIMS.len() as f32).sqrt()
}

pub fn nearest(brands: &[BrandIn], k: usize) -> Vec<Row> {
    let vectors: Vec<[f32; 8]> = brands.iter().map(to_array).collect();
    let threads = thread::available_parallelism().map(|n| n.get()).unwrap_or(4).max(1);
    let chunk = (brands.len() + threads - 1) / threads.max(1);
    let chunk = chunk.max(1);

    let mut rows: Vec<Row> = Vec::with_capacity(brands.len());
    thread::scope(|scope| {
        let handles: Vec<_> = (0..brands.len())
            .step_by(chunk)
            .map(|start| {
                let vectors = &vectors;
                scope.spawn(move || {
                    let end = (start + chunk).min(vectors.len());
                    (start..end)
                        .map(|i| {
                            // Keep the k best in a small sorted buffer.
                            let mut best: Vec<(f32, usize)> = Vec::with_capacity(k + 1);
                            for (j, other) in vectors.iter().enumerate() {
                                if i == j {
                                    continue;
                                }
                                let s = similarity(&vectors[i], other);
                                if best.len() < k || s > best[best.len() - 1].0 {
                                    let pos = best.partition_point(|(bs, _)| *bs >= s);
                                    best.insert(pos, (s, j));
                                    best.truncate(k);
                                }
                            }
                            (i, best)
                        })
                        .collect::<Vec<_>>()
                })
            })
            .collect();
        for handle in handles {
            for (i, best) in handle.join().expect("worker panicked") {
                rows.push(Row {
                    id: brands[i].id.clone(),
                    neighbours: best
                        .into_iter()
                        .map(|(s, j)| Neighbour { id: brands[j].id.clone(), similarity: (s * 10000.0).round() / 10000.0 })
                        .collect(),
                });
            }
        }
    });
    rows
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;

    fn brand(id: &str, energy: f32) -> BrandIn {
        let mut vector = HashMap::new();
        vector.insert("energy".to_string(), energy);
        BrandIn { id: id.to_string(), vector }
    }

    #[test]
    fn closest_brand_comes_first() {
        let brands = vec![brand("a", 0.1), brand("b", 0.15), brand("c", 0.9), brand("d", 0.5)];
        let rows = nearest(&brands, 2);
        assert_eq!(rows.len(), 4);
        let a = rows.iter().find(|r| r.id == "a").unwrap();
        assert_eq!(a.neighbours[0].id, "b");
        assert_eq!(a.neighbours.len(), 2);
        assert!(a.neighbours.iter().all(|n| n.id != "a"));
    }

    #[test]
    fn identical_vectors_are_fully_similar() {
        let v = [0.3f32; 8];
        assert!((similarity(&v, &v) - 1.0).abs() < 1e-6);
    }
}
