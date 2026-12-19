import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

// Read MAPS_API_KEY from local.properties or environment variable without hard-coding.
val localProps = Properties().apply {
    val localFile = rootProject.file("local.properties")
    if (localFile.exists()) {
        localFile.inputStream().use { load(it) }
    }
}
val rawMapsKey = (localProps.getProperty("MAPS_API_KEY") ?: System.getenv("MAPS_API_KEY") ?: "").trim()
val hasValidMapsKey = rawMapsKey.isNotEmpty() &&
    rawMapsKey != "YOUR_API_KEY" &&
    rawMapsKey.length >= 10

android {
    namespace = "com.resq.emergencymap"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.resq.emergencymap"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0-phase1"

        manifestPlaceholders["MAPS_API_KEY"] = if (hasValidMapsKey) rawMapsKey else ""
        buildConfigField("boolean", "HAS_MAPS_API_KEY", hasValidMapsKey.toString())
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2024.12.01")
    implementation(composeBom)

    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")

    // Google Maps Compose & Play Services Location (used when MAPS_API_KEY is configured)
    implementation("com.google.maps.android:maps-compose:6.4.1")
    implementation("com.google.android.gms:play-services-maps:19.0.0")
    implementation("com.google.android.gms:play-services-location:21.3.0")

    testImplementation("junit:junit:4.13.2")
}
