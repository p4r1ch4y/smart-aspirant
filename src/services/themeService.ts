
import React from 'react';
import { AppTheme } from "@/types/tracker";

// Helper to convert hex to RGB values for Tailwind opacity support
const hexToRgb = (hex: string) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? `${parseInt(result[1], 16)} ${parseInt(result[2], 16)} ${parseInt(result[3], 16)}` : '0 0 0';
};

const PALETTES: Record<string, Record<number, string>> = {
  // Standard Tailwind Colors
  emerald: {
    50: '#ecfdf5', 100: '#d1fae5', 200: '#a7f3d0', 300: '#6ee7b7', 400: '#34d399',
    500: '#10b981', 600: '#059669', 700: '#047857', 800: '#065f46', 900: '#064e3b', 950: '#022c22'
  },
  rose: {
    50: '#fff1f2', 100: '#ffe4e6', 200: '#fecdd3', 300: '#fda4af', 400: '#fb7185',
    500: '#f43f5e', 600: '#e11d48', 700: '#be123c', 800: '#9f1239', 900: '#881337', 950: '#4c0519'
  },
  amber: {
    50: '#fffbeb', 100: '#fef3c7', 200: '#fde68a', 300: '#fcd34d', 400: '#fbbf24',
    500: '#f59e0b', 600: '#d97706', 700: '#b45309', 800: '#92400e', 900: '#78350f', 950: '#451a03'
  },
  orange: {
    50: '#fff7ed', 100: '#ffedd5', 200: '#fed7aa', 300: '#fdba74', 400: '#fb923c',
    500: '#f97316', 600: '#ea580c', 700: '#c2410c', 800: '#9a3412', 900: '#7c2d12', 950: '#431407'
  },
  blue: {
    50: '#eff6ff', 100: '#dbeafe', 200: '#bfdbfe', 300: '#93c5fd', 400: '#60a5fa',
    500: '#3b82f6', 600: '#2563eb', 700: '#1d4ed8', 800: '#1e40af', 900: '#1e3a8a', 950: '#172554'
  }
};

const THEME_PALETTES: Record<AppTheme, { neutral: Record<number, string>, primary: Record<number, string> }> = {
  DEFAULT: {
    // Slate
    neutral: {
      50: '#f8fafc', 100: '#f1f5f9', 200: '#e2e8f0', 300: '#cbd5e1', 400: '#94a3b8',
      500: '#64748b', 600: '#475569', 700: '#334155', 800: '#1e293b', 900: '#0f172a', 950: '#020617'
    },
    // Indigo
    primary: {
      300: '#a5b4fc', 400: '#818cf8', 500: '#6366f1', 600: '#4f46e5', 900: '#312e81'
    }
  },
  MIDNIGHT: {
    // Zinc
    neutral: {
      50: '#fafafa', 100: '#f4f4f5', 200: '#e4e4e7', 300: '#d4d4d8', 400: '#a1a1aa',
      500: '#71717a', 600: '#52525b', 700: '#3f3f46', 800: '#27272a', 900: '#18181b', 950: '#09090b'
    },
    // Violet
    primary: {
      300: '#c4b5fd', 400: '#a78bfa', 500: '#8b5cf6', 600: '#7c3aed', 900: '#4c1d95'
    }
  },
  OCEAN: {
    // Slate
    neutral: {
      50: '#f8fafc', 100: '#f1f5f9', 200: '#e2e8f0', 300: '#cbd5e1', 400: '#94a3b8',
      500: '#64748b', 600: '#475569', 700: '#334155', 800: '#1e293b', 900: '#0f172a', 950: '#020617'
    },
    // Sky
    primary: {
      300: '#7dd3fc', 400: '#38bdf8', 500: '#0ea5e9', 600: '#0284c7', 900: '#0c4a6e'
    }
  },
  FOREST: {
    // Stone
    neutral: {
      50: '#fafaf9', 100: '#f5f5f4', 200: '#e7e5e4', 300: '#d6d3d1', 400: '#a8a29e',
      500: '#78716c', 600: '#57534e', 700: '#44403c', 800: '#292524', 900: '#1c1917', 950: '#0c0a09'
    },
    // Emerald
    primary: {
      300: '#6ee7b7', 400: '#34d399', 500: '#10b981', 600: '#059669', 900: '#064e3b'
    }
  },
  SUNSET: {
    // Neutral
    neutral: {
      50: '#fafafa', 100: '#f5f5f5', 200: '#e5e5e5', 300: '#d4d4d4', 400: '#a3a3a3',
      500: '#737373', 600: '#525252', 700: '#404040', 800: '#262626', 900: '#171717', 950: '#0a0a0a'
    },
    // Orange
    primary: {
      300: '#fdba74', 400: '#fb923c', 500: '#f97316', 600: '#ea580c', 900: '#7c2d12'
    }
  }
};

export const getThemeVariables = (theme: AppTheme, mode: 'LIGHT' | 'DARK' = 'DARK'): React.CSSProperties => {
  const themePalette = THEME_PALETTES[theme] || THEME_PALETTES.DEFAULT;
  const vars: Record<string, string> = {};
  
  // --- Neutral Mapping (Backgrounds, Main Text) ---
  const neutralKeys = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
  neutralKeys.forEach(key => {
    let targetKey = key;
    if (mode === 'LIGHT') {
      if (key === 50) targetKey = 950;
      else if (key === 950) targetKey = 50;
      else targetKey = 1000 - key; 
    }
    const hex = themePalette.neutral[targetKey];
    vars[`--c-slate-${key}`] = hexToRgb(hex);
  });

  // --- Primary Mapping ---
  // In Light mode, we shift lighter primaries to darker ones to ensure text visibility
  // e.g. Primary-400 (Text) becomes Primary-600 in Light Mode.
  const primaryKeys = [300, 400, 500, 600, 900];
  primaryKeys.forEach(key => {
    let targetKey = key;
    if (mode === 'LIGHT') {
        if (key === 300) targetKey = 700; // Not strictly in palette, but let's approximate
        if (key === 400) targetKey = 600;
        // 500, 600, 900 usually stay similar or flip logic depends on usage
        // For buttons (bg-primary-600), we want them to stay darkish or become distinct.
        // Let's keep 600 as 600 for now to keep buttons distinct.
    }
    
    // Fallback if targetKey not in palette (e.g. 700), revert to key
    // Actually our Primary palette is sparse. Let's just use the defined ones carefully.
    // If mode is LIGHT, let's just make sure 400 maps to 600 so text is readable.
    if (mode === 'LIGHT' && key === 400) {
        vars[`--c-primary-400`] = hexToRgb(themePalette.primary[600]);
    } else if (mode === 'LIGHT' && key === 300) {
        vars[`--c-primary-300`] = hexToRgb(themePalette.primary[600]); // Darker for light mode
    } else {
        vars[`--c-primary-${key}`] = hexToRgb(themePalette.primary[key]);
    }
  });


  // --- Semantic Color Mapping (Emerald, Rose, Amber, Orange, Blue) ---
  // We map these to CSS variables so we can invert them in Light Mode.
  // Dark Mode: 900 is Dark Bg, 400 is Light Text.
  // Light Mode: We want 900 to map to 50/100 (Light Bg), and 400 to map to 600/700 (Dark Text).
  
  const semanticColors = ['emerald', 'rose', 'amber', 'orange', 'blue'];
  const semanticKeys = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

  semanticColors.forEach(color => {
      semanticKeys.forEach(key => {
          let targetKey = key;
          if (mode === 'LIGHT') {
              if (key === 50) targetKey = 950;
              else if (key === 950) targetKey = 50;
              else targetKey = 1000 - key; 
          }
          const hex = PALETTES[color][targetKey];
          vars[`--c-${color}-${key}`] = hexToRgb(hex);
      });
  });

  return vars as React.CSSProperties;
};
