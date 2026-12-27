// Small drawings: the pixel name, the icons, and the pen arrow.
const icon = { viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": true } as const;

// "ढाई" on the same pixel grid as the Jersey 10 typeface, which has no Hindi letters.
export const Dhai = () => (
  <svg viewBox="1 7 32 30" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true"><path d="M27 7h5v1H27zM26 8h6v1H26zM25 9h7v1H25zM25 10h5v1H25zM25 11h4v1H25zM26 12h3v1H26zM27 13h3v1H27zM1 14h32v1H1zM1 15h32v1H1zM1 16h32v1H1zM9 17h4v1H9zM16 17h4v1H16zM27 17h4v1H27zM8 18h5v1H8zM16 18h4v1H16zM26 18h5v1H26zM4 19h9v1H4zM16 19h4v1H16zM23 19h8v1H23zM3 20h10v1H3zM16 20h4v1H16zM22 20h9v1H22zM2 21h11v1H2zM16 21h4v1H16zM22 21h9v1H22zM2 22h5v1H2zM16 22h4v1H16zM22 22h4v1H22zM2 23h4v1H2zM8 23h4v1H8zM16 23h4v1H16zM22 23h8v1H22zM2 24h4v1H2zM7 24h6v1H7zM16 24h4v1H16zM22 24h9v1H22zM2 25h4v1H2zM7 25h7v1H7zM16 25h4v1H16zM22 25h10v1H22zM2 26h4v1H2zM7 26h3v1H7zM11 26h3v1H11zM16 26h4v1H16zM23 26h9v1H23zM2 27h4v1H2zM7 27h3v1H7zM11 27h3v1H11zM16 27h4v1H16zM28 27h4v1H28zM2 28h4v1H2zM7 28h3v1H7zM11 28h3v1H11zM16 28h4v1H16zM22 28h2v1H22zM28 28h4v1H28zM2 29h11v1H2zM16 29h4v1H16zM22 29h10v1H22zM3 30h10v1H3zM16 30h4v1H16zM22 30h9v1H22zM4 31h8v1H4zM16 31h4v1H16zM22 31h9v1H22zM24 32h4v1H24zM24 33h4v1H24zM25 34h4v1H25zM25 35h5v1H25zM26 36h4v1H26z" /></svg>
);
export const Play = () => <svg {...icon}><path d="M6 3.5v17L20.5 12z" /></svg>;
export const Stop = () => <svg {...icon}><path d="M5 5h14v14H5z" /></svg>;
export const Mic = () => <svg {...icon}><path d="M12 2.5a3.7 3.7 0 0 0-3.7 3.7v5.4a3.7 3.7 0 0 0 7.4 0V6.2A3.7 3.7 0 0 0 12 2.5zM4.8 10.5h2.4a4.8 4.8 0 0 0 9.6 0h2.4a7.2 7.2 0 0 1-6 7.1v3.9h-2.4v-3.9a7.2 7.2 0 0 1-6-7.1z" /></svg>;
export const Next = () => <svg {...icon}><path d="M12.5 4 20.5 12l-8 8-2.4-2.4 3.9-3.9H3.5v-3.4H14l-3.9-3.9z" /></svg>;
export const Book = () => <svg {...icon}><path d="M3 4h7.2L12 5.6 13.8 4H21v15h-7L12 20.6 10 19H3zm8 3.2L9.4 6H5v11h5.6l.4.3zm2 0v10.1l.4-.3H19V6h-4.4z" fillRule="evenodd" /></svg>;
export const Camera = () => <svg {...icon}><path d="M8.5 4h7l1.6 3H22v13H2V7h4.9zM12 9a4.3 4.3 0 1 0 0 8.6A4.3 4.3 0 0 0 12 9z" fillRule="evenodd" /></svg>;
export const Tick = () => <svg {...icon}><path d="M3 12.8 5.6 10l4 4L18.6 5 21.2 7.7 9.6 19.4z" /></svg>;
export const Smile = () => (
  <svg viewBox="0 0 40 40" aria-hidden="true">
    <circle cx="20" cy="20" r="19" fill="var(--burgundy)" />
    <path d="M13.6 12.5v5.2M26.4 12.5v5.2M10.8 23.4c3.4 7 15 7 18.4 0" fill="none" stroke="var(--cream)" strokeWidth="3.2" strokeLinecap="round" />
  </svg>
);
export const Face = ({ sad = false }) => (
  <svg className="face" viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="60" r="56" fill="var(--paper)" stroke="var(--burgundy)" strokeWidth="4" />
    <circle cx="29" cy="70" r="8" fill="var(--burgundy)" /><circle cx="91" cy="70" r="8" fill="var(--burgundy)" />
    <ellipse cx="44" cy="48" rx="5" ry="9" fill="var(--burgundy)" /><ellipse cx="76" cy="48" rx="5" ry="9" fill="var(--burgundy)" />
    <path d={sad ? "M44 82c9-4 22-4 32 1" : "M36 72c8 22 40 22 48 0"} fill="none" stroke="var(--burgundy)" strokeWidth="5" strokeLinecap="round" />
  </svg>
);
export const Arrow = () => (
  <svg viewBox="0 0 48 32" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3.4 28.6C12 25.8 26.5 18.2 42.8 4.8M29.6 4.2c4.7.9 9.2 1 13.6.3-1.9 4-3 8.2-3.2 12.9" />
  </svg>
);
