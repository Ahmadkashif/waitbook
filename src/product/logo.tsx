import { name } from "./logo-name";
/** A waiting-room ticket with a line of people on it, the first one let through. */
export const Symbol = () => <path fillRule="evenodd" d="M8 6h32a5 5 0 0 1 5 5v7a6 6 0 0 0 0 12v7a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5v-7a6 6 0 0 0 0-12v-7a5 5 0 0 1 5-5zM17 13a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM11 35v-5a6 6 0 0 1 12 0v5zM31 13a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM25 35v-5a6 6 0 0 1 12 0v5z" />;
/** The name is drawn, not typed, so it looks the same before the font loads. */
export const Logo = () => <svg viewBox={`0 0 ${name.width} 48`} role="img" aria-label="Waitbook" fill="currentColor"><Symbol /><path d={name.path} /></svg>;
