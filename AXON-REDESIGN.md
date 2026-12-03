# AXON-inspired profile preview

This branch changes presentation only. The original portfolio renderer is extracted to assets/js/portfolio.js, and the original CSS to assets/css/base.css. All i18n JSON, bundle, CV PDFs, evidence assets and generators remain unchanged.

- Desktop: fixed viewport, independently scrollable project and profile panels, real project category filters and live visible-project counter.
- Mobile: scrollable page with all sections and projects, not hidden.
- GPU: original procedural twisted torus, WebGL2 point sprites and a half-float advected/damped wake driven by cursor/touch. This is a lightweight approximation of the reference, not its exact SDF or pressure-projected Navier–Stokes solver. Counts are 16,384/32,768/65,536, reducing if slow; optional 262,144 particles via ?graphics=ultra.
- No external JS or media dependency. Existing real evidence is used; no AXON studio videos or false project media.
- Static procedural SVG cloud fallback for missing WebGL2/float framebuffer; reduced motion freezes the cloud; hidden tabs stop drawing.
- Existing language detection, storage, PDF links, filtering, terminal and evidence modal retained. Filter selection now persists across language switches.

## Validation
Run npm ci, npx playwright install chromium, then node scripts/test-axon.mjs.
The smoke test exercises ten languages, all PDF URLs, filter persistence, modal, desktop/mobile overflow and disabled-WebGL fallback. Real GPU appearance/performance and interaction need browser/device review; the lightweight wake is not a complete physical fluid solver.
