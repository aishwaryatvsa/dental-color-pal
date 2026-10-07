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
- Keep AcuShade analysis client-side and explicitly simulated; no image is sent to a server and fixed metrics must never be presented as real diagnoses.
- Keep diagnostic values and export content in a shared browser-safe module so the display, clipboard, and PDF stay consistent.
- Define clinical visual roles in src/styles.css and use the shared Button for dashboard actions to maintain consistent presentation.
