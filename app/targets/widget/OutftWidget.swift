import WidgetKit
import SwiftUI

// Shared with the app via the App Group (see src/widget.ts for the writer).
let appGroup = "group.app.outft.ios"

struct StreakEntry: TimelineEntry {
    let date: Date
    let streak: Int
    let longest: Int
    let loggedToday: Bool
    let days: [Bool]   // last 7 days, oldest first, last = today
    let name: String
}

struct Provider: TimelineProvider {
    func read() -> StreakEntry {
        let d = UserDefaults(suiteName: appGroup)
        let raw = d?.string(forKey: "days") ?? "0000000"
        let flags = raw.map { $0 == "1" }
        return StreakEntry(
            date: Date(),
            streak: d?.integer(forKey: "streak") ?? 0,
            longest: d?.integer(forKey: "longest") ?? 0,
            loggedToday: d?.bool(forKey: "loggedToday") ?? false,
            days: flags.count == 7 ? flags : Array(repeating: false, count: 7),
            name: d?.string(forKey: "name") ?? ""
        )
    }
    func placeholder(in context: Context) -> StreakEntry {
        StreakEntry(date: Date(), streak: 5, longest: 9, loggedToday: false,
                    days: [false, true, true, true, true, true, false], name: "")
    }
    func getSnapshot(in context: Context, completion: @escaping (StreakEntry) -> Void) { completion(read()) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<StreakEntry>) -> Void) {
        // Refresh at the next midnight so "log today" resets even if the app isn't opened.
        let next = Calendar.current.nextDate(after: Date(), matching: DateComponents(hour: 0, minute: 5),
                                             matchingPolicy: .nextTime) ?? Date().addingTimeInterval(3600)
        completion(Timeline(entries: [read()], policy: .after(next)))
    }
}

let ink = Color(red: 0.10, green: 0.10, blue: 0.10)
let cream = Color(red: 0.94, green: 0.92, blue: 0.89)

struct DotRow: View {
    let days: [Bool]
    var body: some View {
        HStack(spacing: 6) {
            ForEach(0..<7, id: \.self) { i in
                Circle()
                    .fill(days[i] ? cream : cream.opacity(0.18))
                    .overlay(Circle().stroke(cream.opacity(i == 6 ? 0.9 : 0), lineWidth: 1))
                    .frame(width: 10, height: 10)
            }
        }
    }
}

struct OutftWidgetView: View {
    @Environment(\.widgetFamily) var family
    let entry: StreakEntry

    var cta: String { entry.loggedToday ? "logged today" : (entry.streak > 0 ? "log today to keep it alive" : "log your first outfit") }

    var body: some View {
        Group {
            if family == .systemMedium {
                HStack(alignment: .center, spacing: 18) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("outft.").font(.system(size: 13, design: .serif)).foregroundColor(cream.opacity(0.7))
                        Text("\(entry.streak)").font(.system(size: 54, weight: .light, design: .serif)).foregroundColor(cream)
                        Text(entry.streak == 1 ? "day streak" : "day streak").font(.system(size: 11)).foregroundColor(cream.opacity(0.7))
                    }
                    VStack(alignment: .leading, spacing: 10) {
                        DotRow(days: entry.days)
                        Text(cta).font(.system(size: 12)).foregroundColor(cream)
                        if !entry.loggedToday {
                            Text("+ log today's outfit")
                                .font(.system(size: 12, weight: .medium)).foregroundColor(ink)
                                .padding(.horizontal, 12).padding(.vertical, 7)
                                .background(cream).clipShape(Capsule())
                        } else {
                            Text("longest \(entry.longest)").font(.system(size: 11)).foregroundColor(cream.opacity(0.6))
                        }
                    }
                    Spacer(minLength: 0)
                }
            } else {
                VStack(alignment: .leading, spacing: 4) {
                    Text("outft.").font(.system(size: 12, design: .serif)).foregroundColor(cream.opacity(0.7))
                    Spacer(minLength: 0)
                    Text("\(entry.streak)").font(.system(size: 46, weight: .light, design: .serif)).foregroundColor(cream)
                    Text("day streak").font(.system(size: 10)).foregroundColor(cream.opacity(0.7))
                    DotRow(days: entry.days).padding(.top, 2)
                    Text(entry.loggedToday ? "logged today ✓" : "tap to log today")
                        .font(.system(size: 10, weight: .medium)).foregroundColor(cream).padding(.top, 2)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .widgetURL(URL(string: entry.loggedToday ? "outft://home" : "outft://camera"))
        .containerBackground(ink, for: .widget)
    }
}

@main
struct OutftWidget: Widget {
    let kind = "OutftStreakWidget"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: Provider()) { entry in
            OutftWidgetView(entry: entry)
        }
        .configurationDisplayName("Outfit streak")
        .description("Your daily outfit streak. Tap to log today's outfit.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}
