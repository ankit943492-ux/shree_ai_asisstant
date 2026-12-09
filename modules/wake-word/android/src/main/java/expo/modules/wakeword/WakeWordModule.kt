package expo.modules.wakeword

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * JS bridge for the always-ready wake-word foreground service.
 *
 * Only Android is supported. On web / Expo Go the module is simply not registered,
 * so `lib/wakeWord.ts` falls back to the in-app wake word.
 */
class WakeWordModule : Module() {
  private var wakeReceiver: BroadcastReceiver? = null

  override fun definition() = ModuleDefinition {
    Name("WakeWord")

    Events("onWake")

    Function("isRunning") {
      WakeWordService.isRunning
    }

    Function("start") { options: Map<String, Any?> ->
      val context = appContext.reactContext
        ?: throw IllegalStateException("Android context is not available")

      val phrases = (options["phrases"] as? List<*>)
        ?.mapNotNull { it as? String }
        ?.filter { it.isNotBlank() }
        ?: emptyList()
      val locale = options["locale"] as? String ?: "en-IN"
      val deepLink = options["deepLink"] as? String ?: "shreeai://voice?wake=1"

      val intent = Intent(context, WakeWordService::class.java).apply {
        putStringArrayListExtra(WakeWordService.EXTRA_PHRASES, ArrayList(phrases))
        putExtra(WakeWordService.EXTRA_LOCALE, locale)
        putExtra(WakeWordService.EXTRA_DEEPLINK, deepLink)
      }
      ContextCompat.startForegroundService(context, intent)

      registerWakeReceiver(context)
      true
    }

    Function("stop") {
      val context = appContext.reactContext
      if (context != null) {
        context.stopService(Intent(context, WakeWordService::class.java))
      }
      unregisterWakeReceiver()
      true
    }

    OnDestroy {
      unregisterWakeReceiver()
    }
  }

  private fun registerWakeReceiver(context: Context) {
    if (wakeReceiver != null) return
    val receiver = object : BroadcastReceiver() {
      override fun onReceive(ctx: Context?, intent: Intent?) {
        val phrase = intent?.getStringExtra(WakeWordService.EXTRA_MATCHED) ?: ""
        sendEvent("onWake", mapOf("phrase" to phrase))
      }
    }
    wakeReceiver = receiver
    val filter = IntentFilter(WakeWordService.ACTION_WAKE)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      context.registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED)
    } else {
      @Suppress("UnspecifiedRegisterReceiverFlag")
      context.registerReceiver(receiver, filter)
    }
  }

  private fun unregisterWakeReceiver() {
    val context = appContext.reactContext
    val receiver = wakeReceiver
    if (context != null && receiver != null) {
      try {
        context.unregisterReceiver(receiver)
      } catch (_: Exception) {
        // already unregistered
      }
    }
    wakeReceiver = null
  }
}
