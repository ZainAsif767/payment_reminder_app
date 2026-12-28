import WidgetKit
import SwiftUI

struct Review: TimelineEntry {
    let date: Date
    let count: Int
    let action: String
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> Review {
        Review(date: Date(), count: 2, action: "Review a bill")
    }
    func getSnapshot(in context: Context, completion: @escaping (Review) -> Void) {
        completion(placeholder(in: context))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Review>) -> Void) {
        let prefs = UserDefaults(suiteName: "group.com.zainasif.duewise")
        let updated = prefs?.object(forKey: "updated") as? Date ?? .distantPast
        let fresh = updated.timeIntervalSinceNow > -86400
        let count = fresh ? (prefs?.integer(forKey: "count") ?? -1) : -1
        let action = count < 0 ? "Open Duewise" : (prefs?.string(forKey: "action") ?? "Review")
        let entry = Review(date: Date(), count: count, action: action)
        completion(Timeline(entries: [entry], policy: .after(Date().addingTimeInterval(3600))))
    }
}

struct ReviewView: View {
    let entry: Review
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("Duewise · 7 days").font(.caption.bold())
            Text(entry.count < 0 ? "—" : String(entry.count)).font(.largeTitle.bold())
            Text(entry.action).font(.subheadline.bold()).foregroundColor(.orange)
        }
        .widgetURL(URL(string: "duewise://review"))
        .privacySensitive()
    }
}

@main
struct DuewiseWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "DuewiseReview", provider: Provider()) { entry in
            if #available(iOS 17.0, *) {
                ReviewView(entry: entry).containerBackground(.background, for: .widget)
            } else {
                ReviewView(entry: entry).padding()
            }
        }
        .configurationDisplayName("Duewise")
        .description("See deadlines without names or amounts.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}
