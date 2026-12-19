package com.resq.emergencymap.voice

import android.content.Context
import android.speech.tts.TextToSpeech
import java.util.Locale

/**
 * Android TextToSpeech manager for spoken turn-by-turn directions and Emergency Alerts.
 * Supports English (en-US) and Kannada (kn-IN) with clean fallback when a voice pack is missing.
 */
class VoiceGuidanceManager(context: Context) {

    private var tts: TextToSpeech? = null
    private var isReady: Boolean = false
    private var pendingUtterance: Pair<String, String>? = null
    var isKannadaVoiceAvailable: Boolean = true
        private set

    init {
        tts = TextToSpeech(context.applicationContext) { status ->
            if (status == TextToSpeech.SUCCESS) {
                val engine = tts ?: return@TextToSpeech
                val knCheck = engine.isLanguageAvailable(Locale("kn", "IN"))
                isKannadaVoiceAvailable = knCheck != TextToSpeech.LANG_MISSING_DATA &&
                    knCheck != TextToSpeech.LANG_NOT_SUPPORTED
                applyLocale(engine, "en-US")
                engine.setSpeechRate(0.92f)
                isReady = true
                pendingUtterance?.let { (queuedText, queuedLang) ->
                    pendingUtterance = null
                    applyLocale(engine, queuedLang)
                    engine.speak(queuedText, TextToSpeech.QUEUE_FLUSH, null, "resq-queued")
                }
            }
        }
    }

    private fun applyLocale(engine: TextToSpeech, languageTag: String) {
        val isKn = languageTag.startsWith("kn", ignoreCase = true)
        val target = if (isKn) {
            Locale("kn", "IN")
        } else {
            Locale.US
        }
        val result = engine.setLanguage(target)
        if (result == TextToSpeech.LANG_MISSING_DATA ||
            result == TextToSpeech.LANG_NOT_SUPPORTED
        ) {
            if (isKn) isKannadaVoiceAvailable = false
            engine.setLanguage(Locale.US)
        }
    }

    fun speak(text: String, isMuted: Boolean, languageTag: String = "en-US") {
        if (isMuted || text.isBlank()) {
            stop()
            return
        }
        val engine = tts ?: return
        if (!isReady) {
            pendingUtterance = text to languageTag
            return
        }
        applyLocale(engine, languageTag)
        engine.speak(text, TextToSpeech.QUEUE_FLUSH, null, "resq-voice-${System.currentTimeMillis()}")
    }

    fun stop() {
        pendingUtterance = null
        tts?.stop()
    }

    fun shutdown() {
        pendingUtterance = null
        tts?.stop()
        tts?.shutdown()
        tts = null
        isReady = false
    }
}
