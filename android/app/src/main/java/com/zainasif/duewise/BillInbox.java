package com.zainasif.duewise;

import android.content.Intent;
import android.net.Uri;
import android.os.SystemClock;
import android.util.Base64;
import androidx.core.content.IntentCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

@CapacitorPlugin(name = "BillInbox")
public class BillInbox extends Plugin {
    private Uri pending;
    private long until;

    @Override public void load() { accept(getActivity().getIntent()); }
    @Override protected void handleOnNewIntent(Intent intent) { accept(intent); }

    private synchronized void accept(Intent intent) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return;
        Uri uri = IntentCompat.getParcelableExtra(intent, Intent.EXTRA_STREAM, Uri.class);
        if (uri == null || !"content".equals(uri.getScheme())
                || (intent.getFlags() & Intent.FLAG_GRANT_READ_URI_PERMISSION) == 0
                || (getContext().getPackageName() + ".fileprovider").equals(uri.getAuthority())) return;
        pending = uri;
        until = SystemClock.elapsedRealtime() + 300000L;
        intent.removeExtra(Intent.EXTRA_STREAM);
        notifyListeners("available", new JSObject());
    }

    @PluginMethod public synchronized void check(PluginCall call) {
        if (SystemClock.elapsedRealtime() >= until) pending = null;
        JSObject result = new JSObject();
        result.put("available", pending != null);
        call.resolve(result);
    }

    @PluginMethod public void take(PluginCall call) {
        Uri uri;
        synchronized (this) {
            uri = pending;
            pending = null;
            if (call.getBoolean("discard", false) || uri == null || SystemClock.elapsedRealtime() >= until) {
                call.resolve(new JSObject());
                return;
            }
        }
        try (InputStream stream = getContext().getContentResolver().openInputStream(uri);
             ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            String type = getContext().getContentResolver().getType(uri);
            if (!"image/png".equals(type) && !"image/jpeg".equals(type) && !"image/webp".equals(type))
                throw new IllegalArgumentException();
            byte[] buffer = new byte[16384];
            int n;
            while ((n = stream.read(buffer)) != -1) {
                if (bytes.size() + n > 10485760) throw new IllegalArgumentException();
                bytes.write(buffer, 0, n);
            }
            JSObject result = new JSObject();
            result.put("mime", type);
            result.put("image", Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP));
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Choose a smaller PNG, JPG or WebP.");
        }
    }
}
