# SPEC: STEP pitch film

GOAL: a viewer remembers one thing: STEP narrows the academia-industry gap by putting students inside a simulated tech job. The film is a user journey; the urgency rules are not explained, only stated ("missions with different urgency").
OUTPUT: 1920x1080, 30 fps, 60.0 s, MP4, English voiceover (on-device Kokoro, voice af_heart), bundled sound effects, no music bed.
STORYLINE: A, "Monday, 09:00" (see ../STORYLINES.md). Example student: Lia Carmi.

LOOK: the app's own palette (basil #1b5c39 / #237548 / #0f3622, paper #f6f8f6, ink #17201b), Inter 400/700/900. Real screens only, captured from the local app at 3840x2160 and shown full-frame with camera moves of 1.18x to 1.7x. Highlights are a yellow marker (multiply) or a basil outline.

TIME (voice is the clock), third cut of 2026-12-16 (opening shortened at the user's request):
| s | scene | voice | picture |
| 0.0-14.0 | intro | a condensed purpose statement, two sentences | wordmark with the line "Simulated Tech Experience Platform" under it (voice still says "a simulation platform"); "Professional experience" lands inside "Academic education"; three real screens (environments, processes, challenges); ACADEMIA and INDUSTRY close the gap with STEP between; one benefit |
| 14.0-24.3 | day | Meet Lia ... / a short onboarding | Welcome screen, click on Next, company page, team page, desk |
| 24.3-29.4 | brief | Her manager, an AI colleague ... | chat with Noa: typing, send, brief |
| 29.4-36.45 | work | querying real company data / Marketing pings | SQL run, urgent toast, Maya's message |
| 36.45-40.0 | tasks | two missions, each with a different urgency | real My Tasks, rings on the Important and Urgent chips |
| 40.0-44.8 | fix | checks the numbers, finds a tracking bug | boxed result rows, Maya's relief |
| 44.8-54.45 | proof | feedback on 12 skills, scored from what she did / mentor evidence | report, bars, mentor portal Evidence tab (the Overview tab is not shown: it carries a "Soft-skill" heading) |
| 54.45-60.0 | end | STEP. Real experience, before the first job. | wordmark, "Bridging academia and industry.", CTA |

MOTION: arrivals expo.out 0.45-0.6 s, camera moves power2.inOut 0.65-1.3 s, exits power3.in 0.34-0.42 s. Transitions: flood (2), match cut on a click (3), horizontal push (4), radial reveal (1), zoom-through (1).
SOUND: voice at 1.0; clicks 0.55 on each cursor click; whoosh 0.4 on pushes and floods; notification 0.55 on the urgent toast; pop 0.4 on chips and boxes; chime on Maya's relief and the end card.
BANNED: mockups, dark void with floating UI, glow, particles, click rings, title over dimmed screenshot, invented numbers, the cohort code or any email on screen.
QA: check passes with no errors; UI text at least 26 px after the push; every clicked control is under the cursor on the click frame.
