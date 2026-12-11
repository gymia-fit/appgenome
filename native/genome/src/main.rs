//! genome: the high-intensity half of appgenome.
//!
//!   genome dna <logo.png> <photo.png> [--seed N]   -> brand DNA JSON on stdout
//!   genome fleet <brands.json> [--k N]              -> nearest neighbours JSON on stdout
//!   genome samples <dir>                            -> writes example logos and photos

mod color;
mod dna;
mod fleet;
mod kmeans;
mod samples;

use std::path::Path;
use std::process::ExitCode;

const USAGE: &str = "usage:
  genome dna <logo.png> <photo.png> [--seed N]
  genome fleet <brands.json> [--k N]
  genome samples <dir>";

fn flag(args: &[String], name: &str) -> Option<String> {
    args.iter().position(|a| a == name).and_then(|i| args.get(i + 1).cloned())
}

fn run(args: &[String]) -> Result<(), String> {
    match args.first().map(String::as_str) {
        Some("dna") => {
            let (logo, photo) = match (args.get(1), args.get(2)) {
                (Some(l), Some(p)) => (l, p),
                _ => return Err(USAGE.to_string()),
            };
            let seed = flag(args, "--seed").map(|s| s.parse::<u64>().map_err(|e| e.to_string())).transpose()?.unwrap_or(7);
            let result = dna::analyse(&dna::load_png(Path::new(logo))?, &dna::load_png(Path::new(photo))?, seed);
            println!("{}", serde_json::to_string_pretty(&result).map_err(|e| e.to_string())?);
            Ok(())
        }
        Some("fleet") => {
            let path = args.get(1).ok_or_else(|| USAGE.to_string())?;
            let k = flag(args, "--k").map(|s| s.parse::<usize>().map_err(|e| e.to_string())).transpose()?.unwrap_or(8);
            let raw = std::fs::read_to_string(path).map_err(|e| format!("{}: {}", path, e))?;
            let brands: Vec<fleet::BrandIn> = serde_json::from_str(&raw).map_err(|e| format!("{}: {}", path, e))?;
            let rows = fleet::nearest(&brands, k);
            println!("{}", serde_json::to_string(&rows).map_err(|e| e.to_string())?);
            Ok(())
        }
        Some("samples") => {
            let dir = args.get(1).ok_or_else(|| USAGE.to_string())?;
            for slug in samples::write_samples(Path::new(dir))? {
                eprintln!("wrote {}/{}/logo.png and photo.png", dir, slug);
            }
            Ok(())
        }
        _ => Err(USAGE.to_string()),
    }
}

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    match run(&args) {
        Ok(()) => ExitCode::SUCCESS,
        Err(message) => {
            eprintln!("{}", message);
            ExitCode::FAILURE
        }
    }
}
