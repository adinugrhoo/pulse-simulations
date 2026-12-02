import { Faculty_Glyphic, Figtree, Inter, Jost, Roboto, Rubik } from "next/font/google";

/** SW Vibe Pro theme: Jost is the platform's voice (copy, figures, controls). */
export const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-jost",
});

/** SW Vibe Pro theme: Faculty Glyphic is the venue's voice (titles, dish names). */
export const facultyGlyphic = Faculty_Glyphic({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-faculty-glyphic",
});

/** Figma frames use Figtree end to end — scope it to device screens via className. */
export const figtree = Figtree({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-figtree",
});

/** The terminal's card-reader screens (tap card, done) are set in Roboto in the Terminal Payment file. */
export const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-roboto",
});

/** The tablet's own card reader screens (same-device payment: present card, approved) use Rubik. */
export const rubik = Rubik({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-rubik",
});

/** The POS overlay (Revel-style iPad POS, Pulse Figma 1183:468 / 1173:1129) is set in Inter. */
export const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-inter",
});
