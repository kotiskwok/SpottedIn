package com.kotiskwok.nyclist;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import java.util.UUID;

// The Android app: the website in a Capacitor web view, plus AppGroupPlugin for the share sheet and the sign-in backup.
public class MainActivity extends BridgeActivity {
    // One id per real start; index.html plays the S only when it's new. Android hands the saved state back after clearing the
    // app in the background, and drops it when the person swipes the app away.
    private static final String LAUNCH = "spottedin.launch";
    static String launchId = "";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        String kept = savedInstanceState == null ? null : savedInstanceState.getString(LAUNCH);
        launchId = kept != null ? kept : UUID.randomUUID().toString();
        registerPlugin(AppGroupPlugin.class);
        super.onCreate(savedInstanceState);
        AppGroupPlugin.takeShare(this, getIntent());
    }

    @Override
    public void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        outState.putString(LAUNCH, launchId);
    }

    // "Share → Spotted In" while the app is already open.
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        AppGroupPlugin.takeShare(this, intent);
    }
}
