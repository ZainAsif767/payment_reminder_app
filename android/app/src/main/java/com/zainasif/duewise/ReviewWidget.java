package com.zainasif.duewise;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.widget.RemoteViews;

public class ReviewWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        refresh(context);
    }

    static void refresh(Context context) {
        SharedPreferences prefs = context.getSharedPreferences("review", 0);
        boolean fresh = System.currentTimeMillis() - prefs.getLong("updated", 0) < 86400000L;
        int count = fresh ? prefs.getInt("count", -1) : -1;
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.review);
        views.setTextViewText(R.id.count, count < 0 ? "—" : Integer.toString(count));
        views.setTextViewText(R.id.action, count < 0 ? "Open Duewise" : prefs.getString("action", "Open Duewise"));
        Intent intent = new Intent(context, MainActivity.class).setAction(Intent.ACTION_VIEW)
            .setData(Uri.parse("duewise://review"));
        views.setOnClickPendingIntent(R.id.review, PendingIntent.getActivity(context, 0, intent,
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        AppWidgetManager.getInstance(context).updateAppWidget(new ComponentName(context, ReviewWidget.class), views);
    }
}
