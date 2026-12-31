package com.kotiskwok.nyclist;

import android.content.ClipData;
import android.content.ClipDescription;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.view.textclassifier.TextClassifier;
import android.webkit.JavascriptInterface;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;

/**
 * The Android twin of the iPhone's AppGroupPlugin.swift, with the same methods so src/native.js and src/sync.js work unchanged.
 * - Share → Spotted In: Android hands the shared text to MainActivity, which keeps the link here until the app takes it
 *   (takeLinks). The app then reads it like a pasted link (Add A Spot). There is no separate share extension on Android.
 * - keep / recall / forget: a copy of the sign-in in the app's private storage, so you stay signed in.
 * - pushReady: true only when the build has google-services.json (Firebase). Without it, asking for a push token would crash.
 */
@CapacitorPlugin(name = "AppGroup")
public class AppGroupPlugin extends Plugin {
    private static final String INBOX = "spottedin.inbox";
    private static final String SESSION = "spottedin.session";
    private static final Pattern URL = Pattern.compile("https?://\\S+");

    /** window.SpottedLaunch.id(): this start's id (MainActivity). Plugins load just before the page does, so it's there in time. */
    public static class Launch {
        @JavascriptInterface
        public String id() { return MainActivity.launchId; }
    }

    @Override
    public void load() { getBridge().getWebView().addJavascriptInterface(new Launch(), "SpottedLaunch"); }

    static void takeShare(Context ctx, Intent intent) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return;
        CharSequence text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
        if (text == null) return;
        Matcher m = URL.matcher(text);
        if (!m.find()) return;
        String link = m.group().replaceAll("[)\\].,;!?\"']+$", "");
        SharedPreferences p = ctx.getSharedPreferences(INBOX, Context.MODE_PRIVATE);
        try {
            JSONArray links = new JSONArray(p.getString("links", "[]"));
            links.put(link);
            p.edit().putString("links", links.toString()).apply();
        } catch (Exception e) {
            // A broken inbox: start a new one with this link.
            p.edit().putString("links", new JSONArray().put(link).toString()).apply();
        }
        // Clear it so a rotation or relaunch doesn't add the same link again.
        intent.setAction(Intent.ACTION_MAIN);
        intent.removeExtra(Intent.EXTRA_TEXT);
    }

    /**
     * "Copied A Link?": whether the clipboard holds a link, without reading it (reading shows Android 12's
     * "pasted from your clipboard" toast). Android 12+ classifies copied text; older phones answer link: false.
     * id changes with each copy, so the app offers each one only once.
     */
    @PluginMethod
    public void clipCheck(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            JSObject r = new JSObject();
            r.put("link", false);
            try {
                ClipboardManager cm = (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
                ClipDescription d = cm == null ? null : cm.getPrimaryClipDescription();
                if (d != null) {
                    r.put("id", Build.VERSION.SDK_INT >= 26 ? String.valueOf(d.getTimestamp()) : String.valueOf(d.toString().hashCode()));
                    if (Build.VERSION.SDK_INT >= 31 && d.getClassificationStatus() == ClipDescription.CLASSIFICATION_COMPLETE) {
                        r.put("link", d.getConfidenceScore(TextClassifier.TYPE_URL) >= 0.5f);
                    }
                }
            } catch (Exception e) {}
            call.resolve(r);
        });
    }

    /** Reads the copied text after the person taps Save It. Resolves { text }. */
    @PluginMethod
    public void clipRead(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            JSObject r = new JSObject();
            String text = "";
            try {
                ClipboardManager cm = (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
                ClipData c = cm == null ? null : cm.getPrimaryClip();
                if (c != null && c.getItemCount() > 0) {
                    CharSequence t = c.getItemAt(0).coerceToText(getContext());
                    if (t != null) text = t.toString();
                }
            } catch (Exception e) {}
            r.put("text", text);
            call.resolve(r);
        });
    }

    @PluginMethod
    public void takeLinks(PluginCall call) {
        SharedPreferences p = getContext().getSharedPreferences(INBOX, Context.MODE_PRIVATE);
        JSArray out = new JSArray();
        try {
            JSONArray links = new JSONArray(p.getString("links", "[]"));
            for (int i = 0; i < links.length(); i++) out.put(links.getString(i));
        } catch (Exception e) {}
        p.edit().remove("links").apply();
        JSObject r = new JSObject();
        r.put("links", out);
        call.resolve(r);
    }

    // The iPhone share extension uses these; on Android the app reads shared links itself, so they only answer.
    @PluginMethod
    public void setCity(PluginCall call) { call.resolve(); }

    @PluginMethod
    public void setShareKey(PluginCall call) {
        JSObject r = new JSObject();
        r.put("had", false);
        call.resolve(r);
    }

    @PluginMethod
    public void takeSent(PluginCall call) {
        JSObject r = new JSObject();
        r.put("sent", new JSObject());
        call.resolve(r);
    }

    @PluginMethod
    public void notifications(PluginCall call) {
        JSObject r = new JSObject();
        r.put("status", "prompt");
        call.resolve(r);
    }

    @PluginMethod
    public void pushReady(PluginCall call) {
        Context c = getContext();
        int id = c.getResources().getIdentifier("google_app_id", "string", c.getPackageName());
        JSObject r = new JSObject();
        r.put("ready", id != 0);
        call.resolve(r);
    }

    // ---- The sign-in backup ----
    private SharedPreferences session() { return getContext().getSharedPreferences(SESSION, Context.MODE_PRIVATE); }

    @PluginMethod
    public void keep(PluginCall call) {
        String key = call.getString("key"), value = call.getString("value");
        if (key == null || value == null) { call.reject("key and value needed"); return; }
        boolean ok = session().edit().putString(key, value).commit();
        JSObject r = new JSObject();
        r.put("ok", ok);
        call.resolve(r);
    }

    @PluginMethod
    public void recall(PluginCall call) {
        String key = call.getString("key");
        JSObject r = new JSObject();
        String v = key == null ? null : session().getString(key, null);
        if (v != null) r.put("value", v);
        call.resolve(r);
    }

    @PluginMethod
    public void forget(PluginCall call) {
        String key = call.getString("key");
        if (key != null) session().edit().remove(key).apply();
        call.resolve();
    }
}
