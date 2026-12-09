package expo.modules.wakeword

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import androidx.core.app.NotificationCompat
import java.text.Normalizer
import java.util.Locale

/**
 * Foreground service that listens on-device for the "Hey Shree" wake phrase.
 *
 * Privacy: audio is processed by the Android SpeechRecognizer on the device path only for
 * wake-word matching. The service never stores, uploads or records audio. It stops itself
 * immediately after the wake phrase is detected, posts a single persistent notification
 * (required by Android for a microphone foreground service) and launches the app.
 *
 * Android limits: starting an Activity from the background is restricted on Android 10+.
 * The service attempts the launch and always posts a tappable notification as fallback.
 */
class WakeWordService : Service(), RecognitionListener {
  companion object {
    const val ACTION_WAKE = "expo.modules.wakeword.WAKE"
    const val EXTRA_PHRASES = "phrases"
    const val EXTRA_LOCALE = "locale"
    const val EXTRA_DEEPLINK = "deeplink"
    const val EXTRA_MATCHED = "matched"
    const val CHANNEL_ID = "shree_wake_word"
    const val NOTIF_ID = 4301

    @Volatile
    var isRunning: Boolean = false
      private set
  }

  private var recognizer: SpeechRecognizer? = null
  private var phrases: List<String> = listOf("hey shree", "hey shri", "shree")
  private var locale: String = "en-IN"
  private var deepLink: String = "shreeai://voice?wake=1"
  private var lastWakeAt: Long = 0L
  private val handler = Handler(Looper.getMainLooper())

  override fun onCreate() {
    super.onCreate()
    createChannel()
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    intent?.getStringArrayListExtra(EXTRA_PHRASES)?.let { list ->
      if (list.isNotEmpty()) phrases = list.map { it.lowercase(Locale.ROOT) }
    }
    intent?.getStringExtra(EXTRA_LOCALE)?.let { locale = it }
    intent?.getStringExtra(EXTRA_DEEPLINK)?.let { deepLink = it }

    val notification = buildNotification()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      startForeground(NOTIF_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)
    } else {
      startForeground(NOTIF_ID, notification)
    }
    isRunning = true
    startListening()
    return START_STICKY
  }

  private fun startListening() {
    if (recognizer == null) {
      recognizer = SpeechRecognizer.createSpeechRecognizer(this).also {
        it.setRecognitionListener(this)
      }
    }
    val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
      putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
      putExtra(RecognizerIntent.EXTRA_LANGUAGE, locale)
      putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
      putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5)
      putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
    }
    try {
      recognizer?.startListening(intent)
    } catch (_: Exception) {
      scheduleRestart()
    }
  }

  private fun normalize(text: String): String {
    val lower = text.lowercase(Locale.ROOT)
    val stripped = Normalizer.normalize(lower, Normalizer.Form.NFD)
      .replace("\\p{M}+".toRegex(), "")
    return stripped
      .replace("[^a-z0-9\\u0900-\\u097F ]".toRegex(), " ")
      .replace("\\s+".toRegex(), " ")
      .trim()
  }

  private fun match(text: String): String? {
    val normalized = " ${normalize(text)} "
    for (phrase in phrases) {
      val np = normalize(phrase)
      if (np.isNotEmpty() && normalized.contains(" $np ")) return phrase
      // Hindi word "श्री" is often returned without surrounding spaces or with a prefix.
      if (np.isNotEmpty() && np == "श्री" && normalized.contains("श्री")) return phrase
    }
    return null
  }

  private fun handleTranscript(text: String?) {
    if (text.isNullOrBlank()) return
    val matched = match(text) ?: return
    val now = System.currentTimeMillis()
    if (now - lastWakeAt < 4000) return
    lastWakeAt = now

    sendBroadcast(
      Intent(ACTION_WAKE)
        .setPackage(packageName)
        .putExtra(EXTRA_MATCHED, matched)
    )

    try {
      startActivity(
        Intent(Intent.ACTION_VIEW, Uri.parse(deepLink)).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
          setPackage(packageName)
        }
      )
    } catch (_: Exception) {
      // Background activity starts are blocked on Android 10+; the notification remains.
    }

    try {
      recognizer?.cancel()
    } catch (_: Exception) {
      // ignore
    }
    stopSelf()
  }

  override fun onPartialResults(partialResults: Bundle?) {
    partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.forEach {
      handleTranscript(it)
    }
  }

  override fun onResults(results: Bundle?) {
    results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.forEach {
      handleTranscript(it)
    }
    if (isRunning) scheduleRestart()
  }

  override fun onError(error: Int) {
    if (isRunning) scheduleRestart()
  }

  override fun onEndOfSpeech() {}

  override fun onReadyForSpeech(params: Bundle?) {}

  override fun onBeginningOfSpeech() {}

  override fun onRmsChanged(rmsdB: Float) {}

  override fun onBufferReceived(buffer: ByteArray?) {}

  override fun onEvent(eventType: Int, params: Bundle?) {}

  private fun scheduleRestart() {
    handler.postDelayed({ if (isRunning) startListening() }, 600)
  }

  override fun onDestroy() {
    isRunning = false
    handler.removeCallbacksAndMessages(null)
    try {
      recognizer?.destroy()
    } catch (_: Exception) {
      // ignore
    }
    recognizer = null
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  private fun createChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val manager = getSystemService(NotificationManager::class.java)
      if (manager.getNotificationChannel(CHANNEL_ID) == null) {
        val channel = NotificationChannel(
          CHANNEL_ID,
          "Shree wake word",
          NotificationManager.IMPORTANCE_LOW
        )
        channel.description = "Shown while Shree listens for \u201CHey Shree\u201D."
        manager.createNotificationChannel(channel)
      }
    }
  }

  private fun buildNotification(): Notification {
    val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
    val pendingIntent = PendingIntent.getActivity(
      this,
      0,
      launchIntent ?: Intent(),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    return NotificationCompat.Builder(this, CHANNEL_ID)
      .setContentTitle("SHREE AI is listening")
      .setContentText("Say \u201CHey Shree\u201D to wake the assistant")
      .setSmallIcon(applicationInfo.icon)
      .setOngoing(true)
      .setContentIntent(pendingIntent)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .build()
  }
}
