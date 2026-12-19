/**
 * Safe Web Speech API wrapper for Phase 3 spoken turn-by-turn directions.
 * Mirrors Android TextToSpeech behavior in the web preview without ever throwing
 * in browsers or headless environments where speechSynthesis is unavailable.
 */

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  );
}

export function stopSpokenGuidance(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech engine errors
  }
}

export function speakGuidanceText(
  text: string,
  options: { isMuted: boolean; lang?: string }
): boolean {
  if (options.isMuted || !text.trim()) {
    stopSpokenGuidance();
    return false;
  }
  if (!isSpeechSynthesisSupported()) {
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = options.lang ?? 'en-US';
    utterance.rate = 0.96;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
