package com.zainasif.duewise;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "DuewiseWidget")
public class WidgetBridge extends Plugin {
    @PluginMethod
    public void update(PluginCall call) {
        getContext().getSharedPreferences("review", 0).edit()
            .putInt("count", call.getInt("count", -1))
            .putString("action", call.getString("action", "Open Duewise"))
            .putLong("updated", System.currentTimeMillis()).apply();
        ReviewWidget.refresh(getContext());
        call.resolve();
    }
}
