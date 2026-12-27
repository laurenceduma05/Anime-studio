# PITONG TAON ("Seven Years") - 3-episode tearjerker short series (working draft)

## Logline
Eli waited seven years for Mia, the girl he loved. On the seventh year she coldly rejected him. He hated her for it - until he learned the truth: she pushed him away because she was sick, broke, and running out of heartbeats. She never stopped loving him.

Goal: make viewers cry. 3 episodes x 7:00 (420s), vertical 9:16, every episode ends on a hanging cliffhanger. Tagalog narration/captions (titles/dialog hooks in English/Title Case for discoverability).

## Cast (for 2D ink sprites, drawn procedurally - not AI)
- ELI (21) - architecture scholar, part-time student assistant. Calm, loyal, matiisin. Look: round cream face, bold ink outline, messy black hair tuft, navy jacket, white shirt, stick limbs.
- MIA (19) - freshman, eldest daughter, secret heart patient. Bright, selfless, hides pain with a smile. Look: round cream face, bold ink outline, shoulder-length black hair with bangs, mustard cardigan over white blouse, blue skirt, small red ribbon.
- BEA (19) - Mia's best friend and roommate. High ponytail, teal windbreaker, round glasses, protective.
- MAMA (50) - Mia's mother. Gray-streaked bun, washed pink duster.
- DRA. / DOCTOR (40s) - white coat, teal scrubs, penlight, gentle but serious.

## 3-episode arc (7 min each)

### EPISODE 1 - "PITONG TAON" (The 7-Year Promise)
- Hook (0:00-0:25): rainy night, empty cafe, Eli holds a folded paper with seven little hearts. VO: "Pitong taon akong naghintay. Pinangako niya iyon. Pero pitong araw bago matapos ang ikapitong taon... basted ako."
- Days 1-30: campus gate, corridor, library, milk tea shop. He walks her home, carries her books, helps her study.
- The promise: rainy-day cafe, Mia: "Maghintay ka sa akin ng pitong taon... pagkatapos ng pag-aaral ko, ako naman ang pipiliin mo. Pero ngayon, 19 pa lang ako... at hindi ko pa kayang mahalin ang sarili ko." Eli: "Pitong taon? Kahit pitumpu." He draws seven hearts on a paper card and gives it to her.
- Waiting montage: countdown drawings, calendar, meals, late-night calls. He declines a job offer abroad for her.
- Red flags he ignores: Mia cancels dates, looks pale, gets dizzy on the overpass. He sees her outside the ER with Bea; she says a friend needed her. She hides pills ("vitamins ko lang").
- Breakup (climax): rainy night cafe. Mia coldly breaks up: "Basted ka na, Eli. Ayoko na. Hindi kita mahal. Huwag mo akong hintayin." He is furious, leaves the seven-heart paper on the table, walks into the rain.
- CLIFFHANGER 1: Mia alone in the corridor after he leaves; she collapses, clutching her chest, pills spilling from her bag; camera tilts to her hands shaking as her mother's call lights up her phone - cut to black.

### EPISODE 2 - "ANG SIKRETO NIYA" (The Secret)
- Open: Eli is cold and angry. He boxes her things, deletes photos, keeps the torn seven-heart note in a drawer. He gets distant, avoids the milk tea shop, pushes himself with work.
- Bea confronts him: "Puntahan mo siya." He: "Siya ang nang-iwan." Bea hands him a small box: Mia's diary and medicine bottles.
- Bea's revelation (flashback cutaways via sprites + sets): Mia was never cheating or tired of him. She worked two jobs (tutor + online freelancing) for her family and her meds. Her check-ups started freshman year. She collapsed twice before. She pushed him away because she needs urgent heart surgery, and she didn't want him to spend his 7 years on a sick girl.
- Doctor's explanation: her heart is failing, needs surgery soon, waitlist and hospital bills. He reads Mia's unsent messages: "Eli, kung pwede lang... mahal na mahal kita. Pero ayoko na matali ka sa 'kin."
- Eli rushes to the hospital. Rain. Through the window he sees Mia in a cardiac ward, oxygen tubes, monitor.
- CLIFFHANGER 2: The doctor stops him at the ICU: "Kritikal siya ngayong gabi... kailangan niya ng operasyon - at may isang kailangang magpirma at magbayad." Eli's hands shake as he reaches for the pen.

### EPISODE 3 - "HIHINTAYIN KITA" (I'll Wait)
- Open: hospital room at dawn. Mia wakes; Eli asleep beside her bed still holding her hand. She cries.
- Confession (crying together): "Sinungaling ako, Eli. Hindi kita tinanggihan kasi ayaw kita. Tinanggihan kita kasi natatakot akong maging dahilan kung bakit ka titigil. Mahal na mahal kita... kaya ko nga pinakawalan." Eli: "At ako naman itong tanga... nagalit pa ako. Hindi ko alam na buong mundo mo pala ay ako rin ang hihintay."
- The plan: surgery costs too much. Eli sells his scholarship? He takes every job, his studio/orgmates and campus friends hold a fundraiser, Bea and Mama help. He laminates the seven-heart paper and hangs it on her IV pole: "Pitong taon ka hihintayin. Tapos pitumpu pa."
- Surgery day: hospital garden gazebo at dawn (flashback), waiting room, clock, rain stopping. He prays, holds the note.
- CLIFFHANGER 3 (finale, leave viewers hanging): doctors come out of the OR. Lead doctor's face is unreadable. "Matagumpay ang operasyon... pero..." - cut to black + title card: "PITONG TAON". (Open question: Did she survive? Will they get their 7 years? - hook for Season 2 or the final emotional payoff.)
  - Alternative ending if you prefer an emotional close instead of an open one: 7 years later, small wedding in the hospital garden, Mia in a simple dress, Eli waiting at the altar, seven hearts framed on the table. Final line: "Pitong taon ang hiningi niya. Binigay ko lahat - at uulitin ko pa."

## Production notes (later, when user says go)
- Renderer: Rust on Windows (build rust_renderer.exe; zero-dependency crate in creatures/rust_renderer). Render must NOT use WSL (PowerShell + Windows ffmpeg + Blender 5.2 as needed).
- Visuals: Ricks Clips style hybrid - AI-generated outline-free 3D "PBR storybook" backgrounds via Meta (this prompt pack), overlaid with code-drawn 2D ink-outline bean-head character sprites (lip-sync, expressions, tears, blink) + 2D props (paper note, pill bottle, ECG line, captions).
- No AI-generated people in the backgrounds (empty sets only) - keeps sprites clean and consistent.
- Audio: Tagalog narration + character voices via edge-tts-rust (fil-PH voices) + word timestamps for captions; SFX (rain, heartbeat monitor, phone vibrate, paper tear, door, flatline), emotional piano bed; -14 LUFS.

## Meta image generation rules
- All prompts are in English (Meta image models follow English best).
- Every prompt asks for vertical 9:16 portrait, NO people, NO text/letters/logos/watermarks.
- Keep the main subject in the central vertical band so a square crop still works.
- If Meta gives gibberish signage, cover with blur or a blank sign; reject images with readable text.
