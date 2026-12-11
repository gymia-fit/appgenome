//! Logo + gym photo -> brand DNA (primary colour, palettes, style vector).
//!
//! The style vector comes from measurable image signals (colourfulness,
//! contrast, detail, warmth, hue spread). These are heuristics, documented
//! next to each formula; a vision model can refine the vector afterwards, but
//! this pass is free, offline and deterministic.

use crate::color::{srgb_to_oklab, Lab};
use crate::kmeans::{kmeans, Cluster};
use serde::Serialize;
use std::fs::File;
use std::path::Path;

pub struct Image {
    pub width: usize,
    pub height: usize,
    /// RGBA8, row-major.
    pub pixels: Vec<u8>,
}

pub fn load_png(path: &Path) -> Result<Image, String> {
    let file = File::open(path).map_err(|e| format!("{}: {}", path.display(), e))?;
    let mut decoder = png::Decoder::new(file);
    decoder.set_transformations(png::Transformations::EXPAND | png::Transformations::STRIP_16);
    let mut reader = decoder.read_info().map_err(|e| format!("{}: {}", path.display(), e))?;
    let mut buf = vec![0; reader.output_buffer_size()];
    let info = reader.next_frame(&mut buf).map_err(|e| format!("{}: {}", path.display(), e))?;
    let (w, h) = (info.width as usize, info.height as usize);
    let src = &buf[..info.buffer_size()];
    let pixels = match info.color_type {
        png::ColorType::Rgba => src.to_vec(),
        png::ColorType::Rgb => src.chunks(3).flat_map(|p| [p[0], p[1], p[2], 255]).collect(),
        png::ColorType::Grayscale => src.iter().flat_map(|&v| [v, v, v, 255]).collect(),
        png::ColorType::GrayscaleAlpha => src.chunks(2).flat_map(|p| [p[0], p[0], p[0], p[1]]).collect(),
        png::ColorType::Indexed => return Err(format!("{}: indexed PNG was not expanded", path.display())),
    };
    Ok(Image { width: w, height: h, pixels })
}

/// Samples at most `max_side` x `max_side` pixels on a regular grid,
/// skipping mostly transparent ones. Returns (lab, x, y) grid samples.
fn sample(image: &Image, max_side: usize) -> (Vec<Lab>, Vec<Option<Lab>>, usize, usize) {
    let step = ((image.width.max(image.height) + max_side - 1) / max_side).max(1);
    let gw = (image.width + step - 1) / step;
    let gh = (image.height + step - 1) / step;
    let mut points = Vec::with_capacity(gw * gh);
    let mut grid = Vec::with_capacity(gw * gh);
    for gy in 0..gh {
        for gx in 0..gw {
            let i = ((gy * step).min(image.height - 1) * image.width + (gx * step).min(image.width - 1)) * 4;
            let px = &image.pixels[i..i + 4];
            if px[3] < 128 {
                grid.push(None);
                continue;
            }
            let lab = srgb_to_oklab(px[0], px[1], px[2]);
            points.push(lab);
            grid.push(Some(lab));
        }
    }
    (points, grid, gw, gh)
}

#[derive(Serialize)]
pub struct Swatch {
    pub hex: String,
    pub weight: f32,
}

#[derive(Serialize)]
pub struct Metrics {
    pub lightness: f32,
    pub chroma: f32,
    pub warm_share: f32,
    pub contrast: f32,
    pub detail: f32,
    pub hue_spread: f32,
}

#[derive(Serialize)]
pub struct StyleVector {
    pub energy: f32,
    pub calm: f32,
    pub warmth: f32,
    pub minimalism: f32,
    pub density: f32,
    pub community: f32,
    pub premium: f32,
    pub playfulness: f32,
}

#[derive(Serialize)]
pub struct BrandDna {
    pub primary: String,
    pub logo_palette: Vec<Swatch>,
    pub photo_palette: Vec<Swatch>,
    pub metrics: Metrics,
    pub vector: StyleVector,
}

fn swatches(clusters: &[Cluster]) -> Vec<Swatch> {
    clusters
        .iter()
        .map(|c| Swatch { hex: c.center.hex(), weight: (c.weight * 1000.0).round() / 1000.0 })
        .collect()
}

fn clamp01(v: f32) -> f32 {
    v.clamp(0.0, 1.0)
}

fn round3(v: f32) -> f32 {
    (clamp01(v) * 1000.0).round() / 1000.0
}

/// The most "brand-like" colour: saturated and present, not background.
fn pick_primary(logo: &[Cluster], photo: &[Cluster]) -> Option<Lab> {
    let score = |c: &Cluster| c.center.chroma() * c.weight.sqrt();
    let candidates = |cs: &[Cluster]| {
        cs.iter()
            .filter(|c| c.center.chroma() > 0.05 && c.weight > 0.02 && c.center.l > 0.25 && c.center.l < 0.92)
            .max_by(|a, b| score(a).partial_cmp(&score(b)).unwrap_or(std::cmp::Ordering::Equal))
            .map(|c| c.center)
    };
    candidates(logo).or_else(|| candidates(photo))
}

pub fn analyse(logo: &Image, photo: &Image, seed: u64) -> BrandDna {
    let (logo_points, _, _, _) = sample(logo, 128);
    let (photo_points, grid, gw, gh) = sample(photo, 160);

    let logo_clusters = kmeans(&logo_points, 5, 25, seed);
    let photo_clusters = kmeans(&photo_points, 6, 25, seed ^ 0x9e37_79b9);

    let n = photo_points.len().max(1) as f32;
    let lightness = photo_points.iter().map(|p| p.l).sum::<f32>() / n;
    let chroma = photo_points.iter().map(|p| p.chroma()).sum::<f32>() / n;
    // Warm = oranges, reds and yellows with real colour in them.
    let warm_share = photo_points
        .iter()
        .filter(|p| p.chroma() > 0.03 && (p.hue() < 110.0 || p.hue() > 340.0))
        .count() as f32
        / n;
    let variance = photo_points.iter().map(|p| (p.l - lightness).powi(2)).sum::<f32>() / n;
    let contrast = clamp01(variance.sqrt() / 0.25);

    // Detail = mean lightness gradient between neighbouring samples.
    let mut gradient = 0.0f32;
    let mut pairs = 0usize;
    for y in 0..gh {
        for x in 0..gw {
            if let Some(here) = grid[y * gw + x] {
                if x + 1 < gw {
                    if let Some(right) = grid[y * gw + x + 1] {
                        gradient += (here.l - right.l).abs();
                        pairs += 1;
                    }
                }
                if y + 1 < gh {
                    if let Some(down) = grid[(y + 1) * gw + x] {
                        gradient += (here.l - down.l).abs();
                        pairs += 1;
                    }
                }
            }
        }
    }
    let detail = clamp01(gradient / pairs.max(1) as f32 / 0.06);
    let colourful = photo_clusters.iter().filter(|c| c.center.chroma() > 0.05 && c.weight > 0.05).count();
    let hue_spread = clamp01(colourful as f32 / 4.0);
    let chroma_n = clamp01(chroma / 0.12);

    let primary = pick_primary(&logo_clusters, &photo_clusters)
        .map(|c| c.hex())
        .unwrap_or_else(|| "#3b6cf6".to_string());
    let logo_dark = logo_clusters.first().map(|c| c.center.l < 0.3).unwrap_or(false);

    let energy = 0.35 * chroma_n + 0.35 * contrast + 0.3 * detail;
    let vector = StyleVector {
        energy: round3(energy),
        // Bright, smooth, low-contrast photos read as calm.
        calm: round3(0.9 - 0.7 * energy + 0.4 * (lightness - 0.5)),
        warmth: round3(0.2 + 1.1 * warm_share),
        minimalism: round3(0.95 - 0.6 * detail - 0.35 * hue_spread),
        density: round3(0.2 + 0.6 * detail + 0.25 * contrast),
        community: round3(0.3 + 0.35 * hue_spread + 0.25 * warm_share),
        // Dark, restrained imagery and a dark logo ground read as premium.
        premium: round3(0.15 + 0.55 * (1.0 - lightness) * (1.0 - chroma_n * 0.6) + if logo_dark { 0.15 } else { 0.0 }),
        playfulness: round3(0.1 + 0.4 * hue_spread + 0.35 * lightness * chroma_n),
    };

    BrandDna {
        primary,
        logo_palette: swatches(&logo_clusters),
        photo_palette: swatches(&photo_clusters),
        metrics: Metrics {
            lightness: round3(lightness),
            chroma: round3(chroma),
            warm_share: round3(warm_share),
            contrast: round3(contrast),
            detail: round3(detail),
            hue_spread: round3(hue_spread),
        },
        vector,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn solid(w: usize, h: usize, rgba: [u8; 4]) -> Image {
        Image { width: w, height: h, pixels: rgba.iter().copied().cycle().take(w * h * 4).collect() }
    }

    #[test]
    fn saturated_logo_colour_becomes_primary() {
        let mut logo = solid(64, 64, [20, 20, 20, 255]);
        for px in logo.pixels.chunks_mut(4).take(1500) {
            px.copy_from_slice(&[230, 60, 20, 255]);
        }
        let photo = solid(64, 64, [200, 200, 200, 255]);
        let dna = analyse(&logo, &photo, 1);
        let r = u8::from_str_radix(&dna.primary[1..3], 16).unwrap();
        assert!(r > 180, "primary {} should be the orange-red", dna.primary);
    }

    #[test]
    fn flat_bright_photo_is_calmer_than_noisy_dark_one() {
        let logo = solid(16, 16, [40, 120, 80, 255]);
        let calm = analyse(&logo, &solid(80, 80, [235, 225, 210, 255]), 3);
        let mut noisy = solid(80, 80, [20, 20, 20, 255]);
        for (i, px) in noisy.pixels.chunks_mut(4).enumerate() {
            if (i / 3 + i / 80) % 2 == 0 {
                px.copy_from_slice(&[255, 90, 10, 255]);
            }
        }
        let loud = analyse(&logo, &noisy, 3);
        assert!(calm.vector.calm > loud.vector.calm);
        assert!(loud.vector.energy > calm.vector.energy);
        assert!(loud.vector.density > calm.vector.density);
    }
}
