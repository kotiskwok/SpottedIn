package com.kotiskwok.nyclist;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

// The Android app: the website in a Capacitor web view, plus AppGroupPlugin for the share sheet and the sign-in backup.
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppGroupPlugin.class);
        super.onCreate(savedInstanceState);
        AppGroupPlugin.takeShare(this, getIntent());
    }

    // "Share → Spotted In" while the app is already open.
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        AppGroupPlugin.takeShare(this, intent);
    }
}
