//! Renders the example brands' logo and gym photo as PNGs, so the repository
//! can demonstrate "upload a logo and a photo -> get an app" without shipping
//! third-party images. Both are drawn procedurally and deterministically.

use crate::kmeans::Rng;
use std::fs::{self, File};
use std::io::BufWriter;
use std::path::Path;

struct Canvas {
    w: usize,
    h: usize,
    px: Vec<[f32; 4]>,
}

impl Canvas {
    fn new(w: usize, h: usize, fill: [f32; 4]) -> Self {
        Canvas { w, h, px: vec![fill; w * h] }
    }

    fn blend(&mut self, x: usize, y: usize, c: [f32; 4]) {
        let p = &mut self.px[y * self.w + x];
        let a = c[3];
        for i in 0..3 {
            p[i] = p[i] * (1.0 - a) + c[i] * a;
        }
        p[3] = (p[3] + a * (1.0 - p[3])).min(1.0);
    }

    /// Fills every pixel whose centre satisfies `inside`, with 4x supersampling.
    fn shape(&mut self, color: [f32; 4], inside: impl Fn(f32, f32) -> bool) {
        for y in 0..self.h {
            for x in 0..self.w {
                let mut hits = 0;
                for (ox, oy) in [(0.25, 0.25), (0.75, 0.25), (0.25, 0.75), (0.75, 0.75)] {
                    if inside(x as f32 + ox, y as f32 + oy) {
                        hits += 1;
                    }
                }
                if hits > 0 {
                    let mut c = color;
                    c[3] *= hits as f32 / 4.0;
                    self.blend(x, y, c);
                }
            }
        }
    }

    fn save(&self, path: &Path) -> Result<(), String> {
        let file = File::create(path).map_err(|e| format!("{}: {}", path.display(), e))?;
        let mut encoder = png::Encoder::new(BufWriter::new(file), self.w as u32, self.h as u32);
        encoder.set_color(png::ColorType::Rgba);
        encoder.set_depth(png::BitDepth::Eight);
        let mut writer = encoder.write_header().map_err(|e| e.to_string())?;
        let data: Vec<u8> = self
            .px
            .iter()
            .flat_map(|p| p.iter().map(|v| (v.clamp(0.0, 1.0) * 255.0).round() as u8).collect::<Vec<_>>())
            .collect();
        writer.write_image_data(&data).map_err(|e| e.to_string())
    }
}

fn rgb(hex: u32, a: f32) -> [f32; 4] {
    [((hex >> 16) & 255) as f32 / 255.0, ((hex >> 8) & 255) as f32 / 255.0, (hex & 255) as f32 / 255.0, a]
}

fn lerp(a: [f32; 4], b: [f32; 4], t: f32) -> [f32; 4] {
    [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, 1.0]
}

/// Iron Forge: hard-edged anvil mark in molten orange on near-black.
fn iron_logo() -> Canvas {
    let mut c = Canvas::new(256, 256, rgb(0x121212, 1.0));
    let orange = rgb(0xff4d1a, 1.0);
    // Anvil face, horn and foot.
    c.shape(orange, |x, y| x > 56.0 && x < 200.0 && y > 82.0 && y < 118.0);
    c.shape(orange, |x, y| x > 18.0 && x < 60.0 && y > 82.0 && y < 118.0 && (y - 82.0) < (x - 18.0) * 0.9);
    c.shape(orange, |x, y| x > 104.0 && x < 152.0 && y >= 118.0 && y < 166.0);
    c.shape(orange, |x, y| x > 72.0 && x < 184.0 && y >= 166.0 && y < 196.0);
    // Spark slash.
    c.shape(rgb(0xffffff, 1.0), |x, y| ((x - 168.0) - (y - 40.0) * -1.2).abs() < 5.0 && y > 28.0 && y < 70.0);
    c
}

/// Iron Forge photo: dark gym, hard diagonal light bars, sparks, grain.
fn iron_photo() -> Canvas {
    let (w, h) = (480usize, 320usize);
    let mut c = Canvas::new(w, h, rgb(0x161616, 1.0));
    let mut rng = Rng::new(0x1a0f);
    for y in 0..h {
        for x in 0..w {
            let band = (((x as f32 + y as f32 * 0.6) / 26.0).floor() as i32) % 4 == 0;
            let base = if band { rgb(0x3a3a3a, 1.0) } else { rgb(0x141414, 1.0) };
            let grain = (rng.next_f32() - 0.5) * 0.12;
            c.px[y * w + x] = [base[0] + grain, base[1] + grain, base[2] + grain, 1.0];
        }
    }
    for _ in 0..220 {
        let (sx, sy) = ((rng.next_f32() * w as f32) as usize, (rng.next_f32() * h as f32) as usize);
        let r = 2 + (rng.next_f32() * 5.0) as usize;
        for y in sy.saturating_sub(r)..(sy + r).min(h) {
            for x in sx.saturating_sub(r)..(sx + r).min(w) {
                c.blend(x, y, rgb(if rng.next_f32() > 0.4 { 0xff5a1f } else { 0xffc21a }, 0.9));
            }
        }
    }
    c
}

/// Bloom Studio: soft five-petal mark in sage, blush centre, transparent ground.
fn bloom_logo() -> Canvas {
    let mut c = Canvas::new(256, 256, [0.0, 0.0, 0.0, 0.0]);
    let sage = rgb(0x6f9c7c, 0.95);
    for i in 0..5 {
        let angle = i as f32 * std::f32::consts::TAU / 5.0 - std::f32::consts::FRAC_PI_2;
        let (px, py) = (128.0 + angle.cos() * 52.0, 128.0 + angle.sin() * 52.0);
        c.shape(sage, move |x, y| (x - px).powi(2) + (y - py).powi(2) < 46.0f32.powi(2));
    }
    c.shape(rgb(0xe9a48f, 1.0), |x, y| (x - 128.0).powi(2) + (y - 128.0).powi(2) < 30.0f32.powi(2));
    c
}

/// Bloom photo: bright, warm, airy studio; soft gradients, almost no detail.
fn bloom_photo() -> Canvas {
    let (w, h) = (480usize, 320usize);
    let mut c = Canvas::new(w, h, rgb(0xf6eee4, 1.0));
    let top = rgb(0xf8f1e8, 1.0);
    let bottom = rgb(0xf1d9c8, 1.0);
    for y in 0..h {
        for x in 0..w {
            let t = y as f32 / h as f32;
            let mut p = lerp(top, bottom, t);
            // Window light, plant and mat as large soft blobs.
            let glow = (-(((x as f32 - 360.0) / 120.0).powi(2) + ((y as f32 - 90.0) / 80.0).powi(2))).exp();
            let plant = (-(((x as f32 - 90.0) / 60.0).powi(2) + ((y as f32 - 170.0) / 90.0).powi(2))).exp();
            let mat = (-(((x as f32 - 250.0) / 170.0).powi(2) + ((y as f32 - 285.0) / 22.0).powi(2))).exp();
            p = lerp(p, rgb(0xffffff, 1.0), glow * 0.6);
            p = lerp(p, rgb(0x8fb39a, 1.0), plant * 0.75);
            p = lerp(p, rgb(0xd99a86, 1.0), mat * 0.7);
            c.px[y * w + x] = p;
        }
    }
    c
}

/// Corner Gym: one plain blue dumbbell on white. The simplest possible mark.
fn corner_logo() -> Canvas {
    let mut c = Canvas::new(256, 256, rgb(0xffffff, 1.0));
    let blue = rgb(0x2f6fdb, 1.0);
    c.shape(blue, |x, y| x > 64.0 && x < 192.0 && y > 118.0 && y < 138.0);
    c.shape(blue, |x, y| x > 44.0 && x < 76.0 && y > 84.0 && y < 172.0);
    c.shape(blue, |x, y| x > 180.0 && x < 212.0 && y > 84.0 && y < 172.0);
    c
}

/// Corner Gym photo: plain, evenly lit room. Little colour, little detail.
fn corner_photo() -> Canvas {
    let (w, h) = (480usize, 320usize);
    let mut c = Canvas::new(w, h, rgb(0xe9ecef, 1.0));
    for y in 0..h {
        for x in 0..w {
            let floor = y > 230;
            let base = if floor { rgb(0xc9ced4, 1.0) } else { rgb(0xeef0f2, 1.0) };
            let shade = (x as f32 / w as f32) * 0.03;
            c.px[y * w + x] = [base[0] - shade, base[1] - shade, base[2] - shade, 1.0];
        }
    }
    c
}

/// Apex Lab: cyan hexagon outline with a magenta core on deep navy.
fn apex_logo() -> Canvas {
    let mut c = Canvas::new(256, 256, rgb(0x0b1530, 1.0));
    let hex = |x: f32, y: f32, r: f32| {
        let (dx, dy) = ((x - 128.0).abs(), (y - 128.0).abs());
        dx <= r * 0.866 && dy <= r - dx * 0.577
    };
    c.shape(rgb(0x22d3ee, 1.0), move |x, y| hex(x, y, 96.0) && !hex(x, y, 78.0));
    c.shape(rgb(0xe936a7, 1.0), |x, y| (x - 128.0).powi(2) + (y - 128.0).powi(2) < 26.0f32.powi(2));
    c
}

/// Apex Lab photo: dark lab, fine grid, screens and neon strips everywhere.
fn apex_photo() -> Canvas {
    let (w, h) = (480usize, 320usize);
    let mut c = Canvas::new(w, h, rgb(0x0c1222, 1.0));
    let mut rng = Rng::new(0xa9e7);
    for y in 0..h {
        for x in 0..w {
            if x % 12 == 0 || y % 12 == 0 {
                c.blend(x, y, rgb(0x1f3a5f, 1.0));
            }
        }
    }
    let neon = [0x22d3ee, 0xe936a7, 0xa3e635, 0xf59e0b, 0x8b5cf6];
    for i in 0..60 {
        let color = neon[i % neon.len()];
        let (sx, sy) = ((rng.next_f32() * (w - 60) as f32) as usize, (rng.next_f32() * (h - 20) as f32) as usize);
        let (bw, bh) = (12 + (rng.next_f32() * 48.0) as usize, 3 + (rng.next_f32() * 14.0) as usize);
        for y in sy..(sy + bh).min(h) {
            for x in sx..(sx + bw).min(w) {
                c.blend(x, y, rgb(color, 0.95));
            }
        }
    }
    c
}

pub fn write_samples(dir: &Path) -> Result<Vec<String>, String> {
    let mut written = Vec::new();
    for (slug, logo, photo) in [
        ("iron-forge", iron_logo(), iron_photo()),
        ("bloom-studio", bloom_logo(), bloom_photo()),
        ("corner-gym", corner_logo(), corner_photo()),
        ("apex-lab", apex_logo(), apex_photo()),
    ] {
        let out = dir.join(slug);
        fs::create_dir_all(&out).map_err(|e| e.to_string())?;
        logo.save(&out.join("logo.png"))?;
        photo.save(&out.join("photo.png"))?;
        written.push(slug.to_string());
    }
    Ok(written)
}
