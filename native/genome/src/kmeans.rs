//! Deterministic k-means++ over OKLab pixels. Same image + same seed always
//! gives the same palette, so generated apps are reproducible.

use crate::color::Lab;

#[derive(Clone, Debug)]
pub struct Cluster {
    pub center: Lab,
    /// Share of pixels in this cluster, 0..1.
    pub weight: f32,
}

/// Small xorshift PRNG; no dependency needed for reproducible seeding.
pub struct Rng(u64);

impl Rng {
    pub fn new(seed: u64) -> Self {
        Rng(seed.max(1))
    }

    pub fn next_f32(&mut self) -> f32 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        (self.0 >> 40) as f32 / (1u64 << 24) as f32
    }
}

fn nearest(point: &Lab, centers: &[Lab]) -> (usize, f32) {
    let mut best = (0, f32::MAX);
    for (i, c) in centers.iter().enumerate() {
        let d = point.dist2(c);
        if d < best.1 {
            best = (i, d);
        }
    }
    best
}

pub fn kmeans(points: &[Lab], k: usize, iterations: usize, seed: u64) -> Vec<Cluster> {
    if points.is_empty() || k == 0 {
        return Vec::new();
    }
    let k = k.min(points.len());
    let mut rng = Rng::new(seed);

    // k-means++ initialisation.
    let mut centers = vec![points[(rng.next_f32() * points.len() as f32) as usize % points.len()]];
    let mut dists: Vec<f32> = points.iter().map(|p| p.dist2(&centers[0])).collect();
    while centers.len() < k {
        let total: f32 = dists.iter().sum();
        if total <= f32::EPSILON {
            break;
        }
        let mut target = rng.next_f32() * total;
        let mut chosen = points.len() - 1;
        for (i, d) in dists.iter().enumerate() {
            target -= d;
            if target <= 0.0 {
                chosen = i;
                break;
            }
        }
        centers.push(points[chosen]);
        let newest = centers[centers.len() - 1];
        for (i, p) in points.iter().enumerate() {
            dists[i] = dists[i].min(p.dist2(&newest));
        }
    }

    let mut assignment = vec![0usize; points.len()];
    for _ in 0..iterations {
        let mut sums = vec![(0.0f32, 0.0f32, 0.0f32, 0usize); centers.len()];
        let mut changed = false;
        for (i, p) in points.iter().enumerate() {
            let (c, _) = nearest(p, &centers);
            if assignment[i] != c {
                assignment[i] = c;
                changed = true;
            }
            let s = &mut sums[c];
            s.0 += p.l;
            s.1 += p.a;
            s.2 += p.b;
            s.3 += 1;
        }
        for (c, s) in sums.iter().enumerate() {
            if s.3 > 0 {
                let n = s.3 as f32;
                centers[c] = Lab { l: s.0 / n, a: s.1 / n, b: s.2 / n };
            }
        }
        if !changed {
            break;
        }
    }

    let mut counts = vec![0usize; centers.len()];
    for p in points {
        counts[nearest(p, &centers).0] += 1;
    }
    let total = points.len() as f32;
    let mut clusters: Vec<Cluster> = centers
        .into_iter()
        .zip(counts)
        .filter(|(_, n)| *n > 0)
        .map(|(center, n)| Cluster { center, weight: n as f32 / total })
        .collect();
    clusters.sort_by(|a, b| b.weight.partial_cmp(&a.weight).unwrap_or(std::cmp::Ordering::Equal));
    clusters
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_two_obvious_groups() {
        let mut points = vec![Lab { l: 0.2, a: 0.0, b: 0.0 }; 300];
        points.extend(vec![Lab { l: 0.9, a: 0.1, b: 0.05 }; 100]);
        let clusters = kmeans(&points, 2, 20, 7);
        assert_eq!(clusters.len(), 2);
        assert!((clusters[0].weight - 0.75).abs() < 0.01);
        assert!((clusters[0].center.l - 0.2).abs() < 0.01);
    }

    #[test]
    fn is_deterministic() {
        let points: Vec<Lab> = (0..500)
            .map(|i| Lab { l: (i % 17) as f32 / 17.0, a: (i % 5) as f32 / 50.0, b: 0.0 })
            .collect();
        let a = kmeans(&points, 4, 15, 42);
        let b = kmeans(&points, 4, 15, 42);
        assert_eq!(a.len(), b.len());
        for (x, y) in a.iter().zip(b.iter()) {
            assert_eq!(x.center, y.center);
        }
    }
}
