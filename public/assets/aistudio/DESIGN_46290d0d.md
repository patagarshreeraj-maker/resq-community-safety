---
name: SafeRoute
colors:
  surface: '#f7f9fb'
  surface-dim: '#d8dadc'
  surface-bright: '#f7f9fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f6'
  surface-container: '#eceef0'
  surface-container-high: '#e6e8ea'
  surface-container-highest: '#e0e3e5'
  on-surface: '#191c1e'
  on-surface-variant: '#44474c'
  inverse-surface: '#2d3133'
  inverse-on-surface: '#eff1f3'
  outline: '#74777d'
  outline-variant: '#c4c6cd'
  surface-tint: '#4e6077'
  primary: '#00050e'
  on-primary: '#ffffff'
  primary-container: '#0b1f33'
  on-primary-container: '#7587a0'
  inverse-primary: '#b5c8e3'
  secondary: '#006876'
  on-secondary: '#ffffff'
  secondary-container: '#58e6ff'
  on-secondary-container: '#006573'
  tertiary: '#090300'
  on-tertiary: '#ffffff'
  tertiary-container: '#2e1901'
  on-tertiary-container: '#a27f5b'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d1e4ff'
  primary-fixed-dim: '#b5c8e3'
  on-primary-fixed: '#081d30'
  on-primary-fixed-variant: '#36485e'
  secondary-fixed: '#a1efff'
  secondary-fixed-dim: '#44d8f1'
  on-secondary-fixed: '#001f25'
  on-secondary-fixed-variant: '#004e59'
  tertiary-fixed: '#ffdcbb'
  tertiary-fixed-dim: '#e7bf97'
  on-tertiary-fixed: '#2b1700'
  on-tertiary-fixed-variant: '#5d4123'
  background: '#f7f9fb'
  on-background: '#191c1e'
  surface-variant: '#e0e3e5'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
    letterSpacing: -0.015em
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.005em
  headline-sm:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.03em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  margin: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

This design system supports an emergency flood relief Android application built for residents, commuters, and first responders in Hubballi, India. The interface must evoke immediate trust, calm authority, and unmistakable clarity under high-stress conditions—such as power outages, heavy rain, and intermittent network connectivity.

The visual language blends **Corporate / Modern** (Material 3) with **High-Contrast / Bold** accessibility principles:
- **Clarity over decoration:** Every element serves a functional purpose. No gradients, decorative blurs, or low-contrast textures that could obscure critical route data in bright sunlight or dim emergency lighting.
- **Unambiguous communication:** Simple, direct wording paired with clear iconography ensures comprehension across varying literacy levels and rapid-glance scenarios.
- **Tactile reliability:** Generous touch targets and distinct surface separation give users confidence that every tap registers accurately, even with wet hands or while moving.

## Colors

The palette is anchored in a **light** color mode with crisp, high-legibility surfaces (`#FFFFFF` and `#F8FAFC`) to maximize readability outdoors and in low-light emergencies.

- **Primary (`#0B1F33`):** Deep navy used for primary headers, high-emphasis text, active navigation indicators, and primary action containers. It provides strong contrast against light surfaces.
- **Secondary / Accent (`#00BCD4`):** Crisp teal used for active route highlights, offline-ready status badges, and secondary interactive accents.
- **Neutral (`#F8FAFC`):** Clean off-white canvas background that separates elevated `#FFFFFF` cards without harsh glare.

### Semantic Hazard Colors
Hazard states must **never** rely on color alone. Every semantic color must be paired with a distinct icon and a concise text label:
- **Blocked (`#D32F2F`):** Impassable roads, severe flooding, or structural hazards. Paired with a stop/block icon and "Blocked" label.
- **Medium Hazard (`#F57C00`):** Partial flooding or slow-moving traffic. Paired with a warning triangle icon and "Medium Hazard" label.
- **Low Hazard (`#FBC02D`):** Minor waterlogging or caution advised. Paired with an info/caution icon and "Low Hazard" label. Use dark navy (`#0B1F33`) text on yellow backgrounds to maintain WCAG AA contrast.
- **Safe (`#2E7D32`):** Verified passable routes and active relief shelters. Paired with a checkmark/shield icon and "Safe" label.

## Typography

The design system uses **Inter** across all roles for its open apertures, tall x-height, and exceptional legibility at small sizes on Android screens.

- **Headlines (`display-lg` to `headline-sm`):** Bold and semibold weights establish immediate hierarchy for emergency alerts, route names, and shelter headings. On mobile viewports, `display-lg-mobile` (28px) replaces `display-lg` (36px) to prevent wrapping on narrow screens.
- **Body (`body-lg` to `body-sm`):** `body-lg` (16px) is the default for primary instructions and shelter details, ensuring comfortable reading without zooming.
- **Labels (`label-lg` to `label-sm`):** Semibold weights with slight positive letter spacing keep button text, hazard badges, and bottom navigation labels crisp and scannable.

## Layout & Spacing

The layout uses a **fluid grid** tailored for Android mobile viewports, ensuring full-bleed map views and edge-to-edge scannable lists.

- **Mobile (360dp – 599dp):** 4-column fluid grid with `1rem` (16dp) outer margins and `1rem` (16dp) gutters. Cards and action bars span all 4 columns for maximum touch area.
- **Tablet (600dp+):** 8-column fluid grid with `1.5rem` (24dp) outer margins and `1rem` (16dp) gutters, allowing side-by-side map and route-list panes.
- **Spacing Rhythm:**
  - `space-xs` (4dp): Tight icon-to-label gaps inside hazard badges.
  - `space-sm` (8dp): Internal padding between stacked text lines.
  - `space-md` (16dp): Standard card padding and vertical gap between list items.
  - `space-lg` (24dp): Section dividers and bottom sheet header clearance.
  - `space-xl` (32dp): Major screen-level separation.

## Elevation & Depth

Visual hierarchy relies on **tonal layers** paired with **low-contrast outlines** rather than heavy drop shadows, preserving crispness in bright outdoor conditions.

- **Base Canvas (`#F8FAFC`):** Houses the primary map or scrollable feed.
- **Elevated Cards & Sheets (`#FFFFFF`):** Sit directly on the canvas with a `1px` ghost border (`#E2E8F0`) to define boundaries clearly without visual noise.
- **Floating Action & Bottom Navigation:** Use subtle ambient shadows (`0 4px 12px rgba(11, 31, 51, 0.12)`) combined with a `1px` top/outer border (`#CBD5E1`) to separate interactive controls from underlying map tiles.

## Shapes

The design system uses a **Rounded** (`2`) shape language aligned with Material 3:
- **Standard (`0.5rem` / 8dp):** Applied to input fields, compact hazard chips, and alert banners.
- **Large (`1rem` / 16dp):** Applied to Material 3 cards, route summary containers, and bottom sheets.
- **Pill (`9999px`):** Applied to primary and secondary action buttons, floating map controls, and active bottom navigation indicators to create unmistakable, friendly touch targets.

## Components

All interactive components must meet a minimum touch target of **48dp × 48dp** (56dp preferred for primary emergency actions).

- **Buttons:** Pill-shaped (`9999px` radius) with `label-lg` typography. Primary buttons use `#0B1F33` fill with `#FFFFFF` text. Secondary/accent buttons use `#00BCD4` fill with `#0B1F33` text. Destructive or SOS actions use `#D32F2F` fill with `#FFFFFF` text.
- **Hazard Chips:** Rounded (`0.5rem` radius) with a tinted background (12% opacity of the semantic color), a `1px` semantic border, a leading 16dp icon, and a `label-md` text label. Never render a hazard chip without both icon and text.
- **Cards:** White (`#FFFFFF`) surface, `1rem` corner radius, `1px` `#E2E8F0` border, and `1rem` internal padding. Route cards display the route name (`headline-sm`), distance/ETA (`body-md`), and a prominent hazard chip.
- **Lists:** Full-width rows separated by `space-sm` gaps or `1px` `#E2E8F0` dividers. Each row has a minimum height of 56dp with leading status icons and trailing chevron indicators.
- **Input Fields:** `0.5rem` corner radius, `#FFFFFF` fill, `1px` `#94A3B8` border (thickening to `2px` `#0B1F33` on focus), and clear `body-lg` placeholder text.
- **Checkboxes & Radio Buttons:** Minimum 48dp touch wrapper around 20dp controls. Selected states use `#0B1F33` fill with `#FFFFFF` checkmarks.
- **Bottom Navigation Bar:** Fixed 80dp height container with `#FFFFFF` background and `1px` `#E2E8F0` top border. Supports 3–4 destinations (e.g., Map, Routes, Shelters, Report). Active items feature a `#00BCD4` (20% opacity) pill indicator behind the icon and `#0B1F33` icon/label color.
- **Offline Status Banner:** Persistent, compact top bar using `#0B1F33` background and `#00BCD4` icon/text to confirm cached map availability when network connectivity drops.