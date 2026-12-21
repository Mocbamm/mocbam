import localFont from "next/font/local";

// Vietnamese and Latin-1 subsets. The original TTFs stay in public/fonts.
// Regenerate each one with pyftsubset <input.ttf> --output-file=<output.woff2>
// --flavor=woff2 --layout-features='*' --notdef-outline --unicodes="U+0000-00FF,U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-036F,U+1EA0-1EF9,U+2000-206F,U+20A0-20CF,U+2100-214F,U+2190-21FF,U+2212,U+2215,U+25CC,U+FEFF,U+FFFD"
// Owner brief 09/11: Coiny for every heading, in place of the paid
// "Handpicked Seashells". It has a single weight, so pages turn off faux bold
// (font-synthesis-weight) wherever it is used. Be Vietnam Pro, the previous
// heading font, stays in public/fonts.
export const storeHeading = localFont({
  src: [{ path: "../../../public/fonts/coiny-400.woff2", weight: "400" }],
  variable: "--font-store-heading",
  display: "swap",
  preload: false,
});

// Owner trial 06/11: Mali for body text. To go back, point these at the
// cabin-*.ttf files, which stay in public/fonts.
export const storeBody = localFont({
  src: [
    { path: "../../../public/fonts/mali-400.woff2", weight: "400" },
    { path: "../../../public/fonts/mali-500.woff2", weight: "500" },
    { path: "../../../public/fonts/mali-600.woff2", weight: "600" },
    { path: "../../../public/fonts/mali-700.woff2", weight: "700" },
  ],
  variable: "--font-store-body",
  display: "swap",
  preload: false,
});
