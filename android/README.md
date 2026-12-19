# ResQ — Android Emergency Map (Phase 1)

Native Android application built with **Kotlin**, **Jetpack Compose**, **Material 3**, and **Google Maps Compose**.

## Opening & Running in Android Studio
1. Open the `android/` folder in **Android Studio** (**File → Open → select `android/`**).
2. Let Gradle sync automatically (configured for Gradle 8.9, Android Gradle Plugin 8.7.3, Kotlin 2.0.21, compileSdk 35, minSdk 24).
3. Click **Run ▶** on an Android emulator or physical device.
   - Without a Google Maps key configured, the app runs immediately using the clearly labeled **Schematic demo map**.
   - All sample data displays the persistent **"DEMO DATA — not live emergency information"** banner.

## Configuring Google Maps API Key (Optional)
Never hard-code an API key in source files:
1. Copy `local.properties.example` to `local.properties` (keep `local.properties` out of Git).
2. Set `MAPS_API_KEY=your_android_maps_key` (or export `MAPS_API_KEY` in your shell environment).
3. Rebuild in Android Studio — the app automatically switches from the Schematic demo map to Google Maps Compose.

## Building an Installable APK
In Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
The generated debug APK will be located at `android/app/build/outputs/apk/debug/app-debug.apk`.
