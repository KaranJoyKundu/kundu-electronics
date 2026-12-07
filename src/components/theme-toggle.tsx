"use client";
import { useEffect, useState } from "react";
type Theme = "light" | "dark";
function applyTheme(theme: Theme) { document.documentElement.dataset.theme = theme; document.documentElement.style.colorScheme = theme; }
export function ThemeToggle() {
 const [theme,setTheme]=useState<Theme>("light");
 useEffect(()=>{const saved=window.localStorage.getItem("kundu-theme");const preferred=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";const initial:Theme=saved==="dark"||saved==="light"?saved:preferred;setTheme(initial);applyTheme(initial);},[]);
 function toggleTheme(){const next:Theme=theme==="dark"?"light":"dark";setTheme(next);applyTheme(next);window.localStorage.setItem("kundu-theme",next);}
 return <button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={theme==="dark"?"Switch to light mode":"Switch to dark mode"} title={theme==="dark"?"Switch to light mode":"Switch to dark mode"} aria-pressed={theme==="dark"}>{theme==="dark"?<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>:<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20.2 15.1A8.4 8.4 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>}<span className="theme-toggle-label">{theme==="dark"?"Dark":"Light"}</span></button>;
}