package com.resq.emergencymap.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

// Civic Sunlight & Calm Authority — outdoor-tested WCAG AA/AAA palette
val NavyPrimary = Color(0xFF0F2438)       // Deep Civic Slate (authority & headers)
val TealSecondary = Color(0xFF0D7A5F)     // Rescue Emerald (safe shelters & primary hero CTA)
val TealFixed = Color(0xFFA7F3D0)         // Soft Emerald highlight on dark headers
val EmeraldSoft = Color(0xFFE6F6F1)       // Soft Emerald tint surface
val CobaltInfo = Color(0xFF1D4ED8)        // Clear Cobalt (location & audio info actions)
val SurfaceCanvas = Color(0xFFF4F6F9)     // Calm Daylight Canvas
val SurfaceCard = Color(0xFFFFFFFF)       // Crisp White card
val SurfaceSubtle = Color(0xFFEDF1F6)     // Subtle secondary surface
val InkPrimary = Color(0xFF14212E)        // High-contrast body ink
val InkMuted = Color(0xFF475569)          // Accessible secondary slate ink
val BorderOutline = Color(0xFFD5DDE7)     // Clean hairline border
val DangerRed = Color(0xFFC81E1E)         // Signal Crimson (blocked roads & Stop)
val DangerContainer = Color(0xFFFEF2F2)   // Soft crimson warning surface
val DangerOnContainer = Color(0xFF881313) // High-contrast crimson ink
val WarningAmberBg = Color(0xFFFEF3C7)    // Daylight Amber (demo & caution strip)
val WarningAmberText = Color(0xFF78350F)  // High-contrast amber ink
val SafeGreen = Color(0xFF15803D)         // Forest Safe Green (high ground)
val SafeGreenBg = Color(0xFFECFDF3)       // Soft safe ground surface

private val ResQColorScheme = lightColorScheme(
    primary = NavyPrimary,
    onPrimary = Color.White,
    primaryContainer = NavyPrimary,
    onPrimaryContainer = TealFixed,
    secondary = TealSecondary,
    onSecondary = Color.White,
    secondaryContainer = EmeraldSoft,
    onSecondaryContainer = NavyPrimary,
    background = SurfaceCanvas,
    onBackground = InkPrimary,
    surface = SurfaceCard,
    onSurface = InkPrimary,
    surfaceVariant = SurfaceSubtle,
    onSurfaceVariant = InkMuted,
    outline = BorderOutline,
    error = DangerRed,
    onError = Color.White,
    errorContainer = DangerContainer,
    onErrorContainer = DangerOnContainer,
)

@Composable
fun ResQTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = ResQColorScheme,
        content = content,
    )
}
