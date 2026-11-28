<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Application rules
- Video-sharing QR codes target a dedicated player route rather than a raw media URL, so mobile browsers load media within a normal page.
- Keep the existing simulation client-side and explicitly labeled; only the separate consented AI action sends a photo server-side, and fixed metrics must never be presented as real diagnoses.
- Keep diagnostic values and export content in a shared browser-safe module so the display, clipboard, and PDF stay consistent.
- Define clinical visual roles in src/styles.css and use the shared Button for dashboard actions to maintain consistent presentation.
- AI shade estimation uses a client-safe server-function declaration and server-only gateway helpers; return uncalibrated confidence and image evidence without inventing CIELAB measurements.
- Store only terminal provider access blocks, never clinical photos or estimates, in the server-only gateway state table; no automated AI retries run.
- Keep sample pixel color conversion and Euclidean comparison in a browser-safe module using colorjs.io; assume sRGB/D65 explicitly and require supplied reference measurements so image metrics cannot masquerade as certified shade validation.
- Measured shade matching ranks a clinician-supplied VITA shade table by CIEDE2000 after gray-patch correction; the published table in src/data/vita3dMaster.ts loads only on the clinician's request, so every result traces to a cited or supplied source.
- Calibration card geometry and patch reference values live in src/data/calibrationCard.ts; the shade panel defaults to them, allows overrides saved in the browser, and fits a per-channel linear-RGB correction from whichever patches were sampled.
- Card detection is a dependency-free canvas routine in src/lib/card-detection.ts (bright-neutral region quad, 4-point homography, QR-texture orientation, patch sanity check); a failed check falls back to manual corners or taps, never blocking the panel.
