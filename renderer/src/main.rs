//! rust_renderer ??? fast frame-to-FFmpeg pipe renderer (Option B: zero-PNG hybrid).
//!
//! Spawns a headless-Edge capture helper (Node + puppeteer-core CDP on the AMD GPU / ANGLE D3D11)
//! that emits JPEG frames on stdout as [u32 big-endian length][jpeg bytes] records, and pipes them
//! straight into ffmpeg stdin (`-f image2pipe -c:v mjpeg -framerate 30 -i -`). No PNG frames ever
//! touch disk; ffmpeg burns captions, muxes the audio mix and encodes H.264 + AAC in one pass.
//!
//! Usage:
//!   rust_renderer --frames 3613 --fps 30 --out final.mp4 --capture-js C:/.../ep4_capture.js
//!                 [--audio mix.wav] [--ass captions.ass --fonts /path/fonts] [--duration 120.424]
//!                 [--ffmpeg /home/stuxnet/.local/bin/ffmpeg] [--node "/mnt/c/Program Files/nodejs/node.exe"]
//!                 [--log /tmp/ffmpeg_ep4.log] [--crf 18] [--overlay-end 0]
use std::env;
use std::fs::File;
use std::io::{BufReader, Read, Write};
use std::process::{Command, Stdio};
use std::time::Instant;

struct Args {
    frames: u64,
    fps: u32,
    out: String,
    capture_js: String,
    audio: Option<String>,
    ass: Option<String>,
    fonts: Option<String>,
    duration: Option<String>,
    ffmpeg: String,
    node: String,
    log: Option<String>,
    crf: u32,
    overlay_end: u32,
    start: u32,
    url: Option<String>,
    extra_vf: Option<String>,
}

fn parse_args() -> Result<Args, String> {
    let mut a = Args {
        frames: 0,
        fps: 30,
        out: String::new(),
        capture_js: env::var("RUST_RENDERER_CAPTURE_JS").unwrap_or_default(),
        audio: None,
        ass: None,
        fonts: None,
        duration: None,
        ffmpeg: env::var("RUST_RENDERER_FFMPEG").unwrap_or_else(|_| "C:/Users/laure/tools/ffmpeg/ffmpeg.exe".into()),
        node: env::var("RUST_RENDERER_NODE").unwrap_or_else(|_| "C:/Program Files/nodejs/node.exe".into()),
        log: None,
        crf: 18,
        overlay_end: 0,
        start: 0,
        url: None,
        extra_vf: None,
    };
    let argv: Vec<String> = env::args().skip(1).collect();
    let mut i = 0;
    while i < argv.len() {
        let key = argv[i].as_str();
        let val = |i: &mut usize| -> Result<String, String> {
            *i += 1;
            argv.get(*i).cloned().ok_or_else(|| format!("missing value for {key}"))
        };
        match key {
            "--frames" => a.frames = val(&mut i)?.parse().map_err(|_| "bad --frames")?,
            "--fps" => a.fps = val(&mut i)?.parse().map_err(|_| "bad --fps")?,
            "--out" => a.out = val(&mut i)?,
            "--capture-js" => a.capture_js = val(&mut i)?,
            "--audio" => a.audio = Some(val(&mut i)?),
            "--ass" => a.ass = Some(val(&mut i)?),
            "--fonts" => a.fonts = Some(val(&mut i)?),
            "--duration" => a.duration = Some(val(&mut i)?),
            "--ffmpeg" => a.ffmpeg = val(&mut i)?,
            "--node" => a.node = val(&mut i)?,
            "--log" => a.log = Some(val(&mut i)?),
            "--crf" => a.crf = val(&mut i)?.parse().map_err(|_| "bad --crf")?,
            "--overlay-end" => a.overlay_end = val(&mut i)?.parse().map_err(|_| "bad --overlay-end")?,
            "--start" => a.start = val(&mut i)?.parse().map_err(|_| "bad --start")?,
            "--url" => a.url = Some(val(&mut i)?),
            "--vf" => a.extra_vf = Some(val(&mut i)?),
            "-h" | "--help" => {
                eprintln!("rust_renderer --frames N --fps 30 --out OUT.mp4 --capture-js PATH [--audio wav] [--ass file.ass --fonts dir] [--duration sec] [--overlay-end N] [--log file]");
                std::process::exit(0);
            }
            other => return Err(format!("unknown argument: {other}")),
        }
        i += 1;
    }
    if a.frames == 0 || a.out.is_empty() || a.capture_js.is_empty() {
        return Err("required: --frames N --out OUT.mp4 --capture-js PATH".into());
    }
    Ok(a)
}

fn main() {
    if let Err(e) = run() {
        eprintln!("rust_renderer: ERROR: {e}");
        std::process::exit(1);
    }
}

fn run() -> Result<(), String> {
    let args = parse_args()?;
    let t0 = Instant::now();

    // 1) capture helper (headless Edge via Node/puppeteer-core) -> binary JPEG stream on stdout
    let mut cap = Command::new(&args.node);
    cap.arg(&args.capture_js)
        .arg("--total")
        .arg(args.frames.to_string())
        .arg("--fps")
        .arg(args.fps.to_string())
        .arg("--overlay-end")
        .arg(args.overlay_end.to_string())
        .arg("--start")
        .arg(args.start.to_string());
    if let Some(u) = &args.url {
        cap.arg("--url").arg(u);
    }
    cap.stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::inherit());
    let mut cap_child = cap.spawn().map_err(|e| format!("spawn capture ({:?}): {e}", args.node))?;
    let cap_out = cap_child.stdout.take().ok_or("capture stdout missing")?;
    let mut cap_reader = BufReader::with_capacity(1 << 20, cap_out);

    // 2) ffmpeg: JPEG frames from stdin -> burn ASS -> x264 + AAC -> mp4
    let mut ff = Command::new(&args.ffmpeg);
    ff.arg("-y").arg("-hide_banner").arg("-loglevel").arg("warning")
        .arg("-f").arg("image2pipe").arg("-c:v").arg("mjpeg")
        .arg("-framerate").arg(args.fps.to_string()).arg("-i").arg("-");
    if let Some(audio) = &args.audio {
        ff.arg("-i").arg(audio);
    }
    let mut vf = args.extra_vf.clone().unwrap_or_default();
    if let Some(ass) = &args.ass {
        let f = match &args.fonts {
            Some(d) => format!("ass={}:fontsdir={}", ass, d),
            None => format!("ass={}", ass),
        };
        if !vf.is_empty() {
            vf.push(',');
        }
        vf.push_str(&f);
    }
    if !vf.is_empty() {
        ff.arg("-vf").arg(&vf);
    }
    ff.arg("-map").arg("0:v:0");
    if args.audio.is_some() {
        ff.arg("-map").arg("1:a:0");
    }
    ff.arg("-c:v").arg("libx264").arg("-preset").arg("medium").arg("-crf").arg(args.crf.to_string())
        .arg("-profile:v").arg("high").arg("-level").arg("4.1")
        .arg("-pix_fmt").arg("yuv420p").arg("-r").arg(args.fps.to_string());
    if args.audio.is_some() {
        ff.arg("-c:a").arg("aac").arg("-b:a").arg("192k").arg("-ar").arg("48000").arg("-ac").arg("2");
    }
    if let Some(d) = &args.duration {
        ff.arg("-t").arg(d);
    }
    ff.arg("-movflags").arg("+faststart").arg(&args.out);
    ff.stdin(Stdio::piped()).stdout(Stdio::null());
    let log_path = args.log.clone().unwrap_or_else(|| "ffmpeg_render.log".into());
    let log_file = File::create(&log_path).map_err(|e| format!("create ffmpeg log {log_path}: {e}"))?;
    ff.stderr(Stdio::from(log_file));
    let mut ff_child = ff.spawn().map_err(|e| format!("spawn ffmpeg ({}): {e}", args.ffmpeg))?;
    let mut ff_in = ff_child.stdin.take().ok_or("ffmpeg stdin missing")?;

    // 3) pump frames: [u32 BE len][jpeg] -> ffmpeg stdin
    let mut buf: Vec<u8> = Vec::with_capacity(1 << 20);
    let mut total_bytes: u64 = 0;
    let mut jpeg_frames: u64 = 0;
    for f in 0..args.frames {
        let mut len_buf = [0u8; 4];
        cap_reader.read_exact(&mut len_buf).map_err(|e| {
            format!("capture stream ended early at frame {f}/{}, wanted 4-byte length: {e}", args.frames)
        })?;
        let len = u32::from_be_bytes(len_buf) as usize;
        if len < 100 || len > 32 * 1024 * 1024 {
            return Err(format!("bad frame length {len} at frame {f}"));
        }
        buf.resize(len, 0);
        cap_reader.read_exact(&mut buf).map_err(|e| format!("capture stream truncated at frame {f}: {e}"))?;
        if &buf[..2] != [0xFF, 0xD8] {
            return Err(format!("frame {f} is not JPEG (no SOI marker)"));
        }
        ff_in.write_all(&buf).map_err(|e| format!("ffmpeg stdin write failed at frame {f}: {e}"))?;
        total_bytes += len as u64;
        jpeg_frames += 1;
        if f % 300 == 0 || f + 1 == args.frames {
            eprintln!("[rust_renderer] frame {}/{} ({:.1}s)", f + 1, args.frames, t0.elapsed().as_secs_f32());
        }
    }
    drop(ff_in); // close stdin so ffmpeg flushes and exits

    // 4) drain/collect exit statuses (ffmpeg stderr already going to the log file)
    let ff_status = ff_child.wait().map_err(|e| format!("wait ffmpeg: {e}"))?;
    let cap_status = cap_child.wait().map_err(|e| format!("wait capture: {e}"))?;
    if !cap_status.success() {
        return Err(format!("capture helper exited with {cap_status}"));
    }
    if !ff_status.success() {
        return Err(format!("ffmpeg exited with {ff_status} (see {log_path})"));
    }
    let el = t0.elapsed().as_secs_f64();
    println!(
        "rust_renderer: OK frames={} jpeg_bytes={} ({:.2} MB) elapsed={:.2}s speed={:.1} fps out={} log={}",
        jpeg_frames, total_bytes, total_bytes as f64 / 1e6, el, jpeg_frames as f64 / el, args.out, log_path
    );
    Ok(())
}
