// The Hearth mark: a flame inside an arched hearth with a base. Shared by
// the icon builder (build-icons.cjs) and the social preview image
// (build-social.cjs), so every picture of the mark uses the same
// geometry. The app header draws the same mark inline (app.js).
const AMBER = "#ffab1a", BG = "#0f0f0f";

// The mark in a 512×512 box. `inner` adds the dark core of the flame
// (in `core`, the colour behind the mark), which is too fine for the
// favicon.
function mark({ inner = true, stroke = 34, color = AMBER, core = BG } = {}) {
  return `<g transform="translate(0 -16)">
  <path d="M150 400 V252 A106 106 0 0 1 362 252 V400" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>
  <line x1="104" y1="400" x2="408" y2="400" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round"/>
  <g transform="translate(256 380) scale(1.1) translate(-256 -380)">
  <path d="M256 204 C272 238 314 262 314 316 C314 350 289 372 256 372 C223 372 198 350 198 316 C198 289 212 270 225 257 C227 278 235 291 246 296 C239 265 240 234 256 204 Z" fill="${color}"/>
  ${inner ? `<path d="M256 294 C267 311 279 322 279 338 C279 351 269 359 256 359 C243 359 233 351 233 338 C233 322 245 311 256 294 Z" fill="${core}"/>` : ""}</g></g>`;
}

module.exports = { AMBER, BG, mark };
