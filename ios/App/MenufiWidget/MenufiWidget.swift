import WidgetKit
import SwiftUI
import AppIntents

// Menufi widget: what to eat next and today's workout, with the cycle day
// as a small line on top. Shown on the home and
// lock screen. The app writes the data (MenufiPlugin.updateWidget) into the
// shared App Group as JSON: two weeks of days, so the widget stays right
// even on days the app isn't opened, plus today's meal times.

private let appGroup = "group.com.ashimaranisingh.menufi"

struct WidgetDay: Codable {
    let d: String          // "2026-11-13"
    let day: Int           // day of cycle
    let label: String      // "Ovulation"
    let color: String      // phase colour, "#f48fb1"
    let deep: String       // darker phase colour for backgrounds
    let periodIn: Int?     // days until next period
}
struct WidgetMeal: Codable {
    let slot: String       // "Lunch"
    let time: String       // "1–2pm"
    let start: Double      // hour, 13
    let end: Double        // hour, 14
    let name: String       // meal name, or "460–560 cal" on Guide days
    let detail: String?    // "About 527 cal"
    let logged: Bool
}
struct WidgetWorkout: Codable {
    let name: String       // "30 min walk", or what she logged
    let detail: String?    // "About 120 cal" / "210 cal burned"
    let done: Bool
    let guess: Bool?       // suggested before she set her energy
}
struct WidgetChallenge: Codable {
    let name: String       // "15 squats, 20 seconds plank"
    let done: Bool
}
struct WidgetCal: Codable {
    let eaten: Int
    let burned: Int
    let target: Int
    let left: Int          // target − eaten + burned; negative when over
}
struct WidgetData: Codable {
    let name: String?
    let days: [WidgetDay]
    let mealsDate: String?
    let meals: [WidgetMeal]
    let workout: WidgetWorkout?
    let challenge: WidgetChallenge?
    let cal: WidgetCal?
}

private func loadData() -> WidgetData? {
    guard let json = UserDefaults(suiteName: appGroup)?.string(forKey: "widgetData"),
          let raw = json.data(using: .utf8) else { return nil }
    return try? JSONDecoder().decode(WidgetData.self, from: raw)
}

private let isoFormatter: DateFormatter = {
    let f = DateFormatter()
    f.calendar = Calendar(identifier: .gregorian)
    f.locale = Locale(identifier: "en_US_POSIX")
    f.timeZone = .current
    f.dateFormat = "yyyy-MM-dd"
    return f
}()

struct MenufiEntry: TimelineEntry {
    let date: Date
    let day: WidgetDay?
    let next: WidgetMeal?
    let allLogged: Bool
    let workout: WidgetWorkout?
    var challenge: WidgetChallenge? = nil
    var cal: WidgetCal? = nil
}

private func entry(at date: Date, data: WidgetData?) -> MenufiEntry {
    let key = isoFormatter.string(from: date)
    let day = data?.days.first { $0.d == key }
    var next: WidgetMeal? = nil
    var allLogged = false
    if let data, data.mealsDate == key {
        let c = Calendar.current.dateComponents([.hour, .minute], from: date)
        let hour = Double(c.hour ?? 0) + Double(c.minute ?? 0) / 60
        let open = data.meals.filter { !$0.logged }
        next = open.first { $0.end > hour } ?? open.last
        allLogged = !data.meals.isEmpty && open.isEmpty
    }
    let workout = data?.mealsDate == key ? data?.workout : nil
    let challenge = data?.mealsDate == key ? data?.challenge : nil
    // A new day with the app not opened yet: nothing eaten, the same target.
    var cal = data?.cal
    if let c = cal, data?.mealsDate != key { cal = WidgetCal(eaten: 0, burned: 0, target: c.target, left: c.target) }
    return MenufiEntry(date: date, day: day, next: next, allLogged: allLogged, workout: workout, challenge: challenge, cal: cal)
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> MenufiEntry {
        MenufiEntry(date: .now,
                    day: WidgetDay(d: "", day: 13, label: "Ovulation", color: "#f48fb1", deep: "#ad1457", periodIn: 15),
                    next: WidgetMeal(slot: "Lunch", time: "1–2pm", start: 13, end: 14, name: "Dal, rice and greens", detail: "About 450 cal", logged: false),
                    allLogged: false,
                    workout: WidgetWorkout(name: "45 min strength", detail: "About 270 cal", done: false, guess: false),
                    cal: WidgetCal(eaten: 860, burned: 0, target: 2100, left: 1240))
    }
    func getSnapshot(in context: Context, completion: @escaping (MenufiEntry) -> Void) {
        let data = loadData()
        completion(data == nil ? placeholder(in: context) : entry(at: .now, data: data))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<MenufiEntry>) -> Void) {
        let data = loadData()
        let cal = Calendar.current
        let now = Date()
        var dates: [Date] = [now]
        // Refresh when each of today's meal windows ends…
        for m in data?.meals ?? [] {
            if let t = cal.date(bySettingHour: Int(m.end), minute: Int((m.end.truncatingRemainder(dividingBy: 1)) * 60), second: 0, of: now), t > now {
                dates.append(t)
            }
        }
        // …and at each midnight for the days the app sent.
        var midnight = cal.startOfDay(for: now)
        for _ in 0..<14 {
            midnight = cal.date(byAdding: .day, value: 1, to: midnight)!
            dates.append(midnight)
        }
        let entries = dates.sorted().map { entry(at: $0, data: data) }
        completion(Timeline(entries: entries, policy: .atEnd))
    }
}

extension Color {
    init(hex: String) {
        var v: UInt64 = 0
        Scanner(string: hex.replacingOccurrences(of: "#", with: "")).scanHexInt64(&v)
        self.init(red: Double((v >> 16) & 0xff) / 255, green: Double((v >> 8) & 0xff) / 255, blue: Double(v & 0xff) / 255)
    }
}

// ── Views ──
// Food and workout lead; the cycle day is a small line at the top.

struct DayLine: View {
    let day: WidgetDay?
    var body: some View {
        HStack(spacing: 5) {
            if let d = day {
                Circle().fill(Color(hex: d.color)).frame(width: 7, height: 7)
                    .overlay(Circle().stroke(Color.white.opacity(0.9), lineWidth: 1))
                Text("Day \(d.day) · \(d.label)")
            } else {
                Text("Menufi")
            }
        }
        .font(.system(size: 11, weight: .semibold))
        .opacity(0.85)
        .lineLimit(1)
    }
}

struct Kicker: View {
    let text: String
    var body: some View {
        Text(text.uppercased()).font(.system(size: 10, weight: .semibold)).tracking(0.6).opacity(0.7).lineLimit(1)
    }
}

struct MealBlock: View {
    let entry: MenufiEntry
    var nameSize: CGFloat = 15
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            if let m = entry.next {
                Kicker(text: m.time.isEmpty ? "Next · \(m.slot)" : "\(m.slot) · \(m.time)")
                Text(m.name).font(.system(size: nameSize, weight: .semibold)).lineLimit(2).minimumScaleFactor(0.85)
                if let d = m.detail { Text(d).font(.system(size: 11, weight: .medium)).opacity(0.8).lineLimit(1) }
            } else if entry.allLogged {
                Kicker(text: "Food")
                Text("All meals logged").font(.system(size: nameSize, weight: .semibold))
            } else {
                Kicker(text: "Food")
                Text("Open Menufi for today’s meals").font(.system(size: 13, weight: .medium)).opacity(0.85)
            }
        }
    }
}

struct WorkoutBlock: View {
    let workout: WidgetWorkout?
    var compact = false
    var body: some View {
        if let w = workout {
            if compact {
                HStack(spacing: 5) {
                    Image(systemName: w.done ? "checkmark.circle.fill" : "figure.run")
                        .font(.system(size: 11, weight: .semibold))
                    Text(w.done ? "Done · \(w.name)" : w.name).font(.system(size: 12, weight: .medium)).lineLimit(1)
                }
            } else {
                VStack(alignment: .leading, spacing: 2) {
                    Kicker(text: w.done ? "Workout · done" : (w.guess == true ? "Workout · suggested" : "Workout today"))
                    HStack(spacing: 5) {
                        Image(systemName: w.done ? "checkmark.circle.fill" : "figure.run").font(.system(size: 13, weight: .semibold))
                        Text(w.name).font(.system(size: 15, weight: .semibold)).lineLimit(2).minimumScaleFactor(0.85)
                    }
                    if let d = w.detail { Text(d).font(.system(size: 11, weight: .medium)).opacity(0.8).lineLimit(1) }
                }
            }
        } else {
            Text("Open Menufi for a workout").font(.system(size: 12, weight: .medium)).opacity(0.85)
        }
    }
}

// Today's challenge if she has one, otherwise today's workout.
struct MoveBlock: View {
    let entry: MenufiEntry
    var compact = false
    var body: some View {
        if let c = entry.challenge {
            if compact {
                HStack(spacing: 5) {
                    Image(systemName: c.done ? "checkmark.circle.fill" : "flame").font(.system(size: 11, weight: .semibold))
                    Text(c.done ? "Done · \(c.name)" : c.name).font(.system(size: 12, weight: .medium)).lineLimit(1)
                }
            } else {
                VStack(alignment: .leading, spacing: 2) {
                    Kicker(text: c.done ? "Challenge · done" : "Today’s challenge")
                    HStack(spacing: 5) {
                        Image(systemName: c.done ? "checkmark.circle.fill" : "flame").font(.system(size: 13, weight: .semibold))
                        Text(c.name).font(.system(size: 15, weight: .semibold)).lineLimit(2).minimumScaleFactor(0.85)
                    }
                }
            }
        } else {
            WorkoutBlock(workout: entry.workout, compact: compact)
        }
    }
}

private func num(_ v: Int) -> String { NumberFormatter.localizedString(from: NSNumber(value: v), number: .decimal) }

// Calories: what's left (one big number), then eaten and target, and a thin bar.
struct CalBlock: View {
    let cal: WidgetCal?
    var big: CGFloat = 24
    var body: some View {
        if let c = cal, c.target > 0 {
            let over = c.left < 0, budget = max(1, c.target + c.burned)
            VStack(alignment: .leading, spacing: 3) {
                HStack(alignment: .firstTextBaseline, spacing: 4) {
                    Text(num(abs(c.left))).font(.system(size: big, weight: .bold)).monospacedDigit()
                    Text(over ? "cal over" : "cal left").font(.system(size: 12, weight: .semibold)).opacity(0.85)
                }
                GeometryReader { g in
                    ZStack(alignment: .leading) {
                        Capsule().fill(Color.white.opacity(0.25))
                        Capsule().fill(over ? Color(hex: "#ffb74d") : Color.white)
                            .frame(width: g.size.width * min(1, CGFloat(c.eaten) / CGFloat(budget)))
                    }
                }.frame(height: 4)
                Text("\(num(c.eaten)) eaten · \(num(c.target)) target").font(.system(size: 11, weight: .medium)).opacity(0.8).lineLimit(1)
            }
        } else {
            VStack(alignment: .leading, spacing: 2) {
                Kicker(text: "Calories")
                Text("Open Menufi to set your target").font(.system(size: 12, weight: .medium)).opacity(0.85)
            }
        }
    }
}

// One line for the next meal (lock screen and the big widget).
struct NextMealLine: View {
    let entry: MenufiEntry
    var body: some View {
        HStack(spacing: 5) {
            Image(systemName: entry.allLogged ? "checkmark.circle.fill" : "fork.knife").font(.system(size: 11, weight: .semibold))
            if let m = entry.next { Text("\(m.slot) · \(m.name)").font(.system(size: 12, weight: .medium)).lineLimit(1) }
            else if entry.allLogged { Text("All meals logged").font(.system(size: 12, weight: .medium)) }
            else { Text("Open Menufi for meals").font(.system(size: 12, weight: .medium)).lineLimit(1) }
        }
    }
}

struct PeriodLine: View {
    let day: WidgetDay?
    var body: some View {
        if let p = day?.periodIn, p > 0 {
            Text(p == 1 ? "Period due tomorrow" : "Period in \(p) days")
                .font(.system(size: 11, weight: .medium)).opacity(0.8).lineLimit(1)
        }
    }
}

struct WidgetBackground: ViewModifier {
    @Environment(\.widgetFamily) var family
    let entry: MenufiEntry
    var showFace = true
    var bg: Color { entry.day.map { Color(hex: $0.deep) } ?? Color(hex: "#2e6b31") }
    func body(content: Content) -> some View {
        content
            .foregroundStyle(family.isAccessory ? Color.primary : Color.white)
            .containerBackground(for: .widget) {
                if family.isAccessory { Color.clear } else {
                    // The background layer is the only one allowed to reach the
                    // widget's edges, so the coach lives here, flush to the bottom.
                    ZStack(alignment: family == .systemMedium ? .bottomTrailing : .topTrailing) {
                        LinearGradient(colors: [bg, bg.opacity(0.82)], startPoint: .top, endPoint: .bottom)
                        if family == .systemMedium {
                            Image("Coach").resizable().scaledToFit()
                                .frame(height: 150).offset(x: 6, y: 0)
                                .accessibilityHidden(true)
                        } else if showFace {
                            Image("CoachFace").resizable().scaledToFit()
                                .frame(height: 56).padding(.top, 6).padding(.trailing, 6)
                                .accessibilityHidden(true)
                        }
                    }
                }
            }
    }
}

struct MenufiWidgetView: View {
    @Environment(\.widgetFamily) var family
    let entry: MenufiEntry

    var body: some View {
        content.modifier(WidgetBackground(entry: entry))
    }

    @ViewBuilder var content: some View {
        switch family {
        case .accessoryInline:
            if let c = entry.cal, c.target > 0, let m = entry.next { Text("\(num(abs(c.left))) cal \(c.left < 0 ? "over" : "left") · \(m.slot)") }
            else if let c = entry.cal, c.target > 0 { Text("\(num(abs(c.left))) cal \(c.left < 0 ? "over" : "left")") }
            else if let m = entry.next { Text("\(m.slot): \(m.name)") }
            else { Text("Menufi") }
        case .accessoryCircular:
            if let c = entry.cal, c.target > 0 {
                Gauge(value: Double(min(c.eaten, c.target + c.burned)), in: 0...Double(max(1, c.target + c.burned))) {
                    Text("cal")
                } currentValueLabel: {
                    VStack(spacing: -2) {
                        Text(num(abs(c.left))).font(.system(size: 13, weight: .bold)).monospacedDigit().minimumScaleFactor(0.6)
                        Text(c.left < 0 ? "OVER" : "LEFT").font(.system(size: 7, weight: .semibold))
                    }
                }
                .gaugeStyle(.accessoryCircularCapacity)
            } else { Image(systemName: "fork.knife") }
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 1) {
                if let c = entry.cal, c.target > 0 {
                    Text("\(num(abs(c.left))) cal \(c.left < 0 ? "over" : "left") · \(num(c.eaten)) eaten")
                        .font(.system(size: 13, weight: .bold)).monospacedDigit().lineLimit(1).minimumScaleFactor(0.8)
                } else {
                    Text("Menufi").font(.system(size: 13, weight: .bold))
                }
                NextMealLine(entry: entry)
                MoveBlock(entry: entry, compact: true)
            }
        case .systemMedium:
            VStack(alignment: .leading, spacing: 6) {
                DayLine(day: entry.day)
                CalBlock(cal: entry.cal, big: 24)
                Spacer(minLength: 0)
                Rectangle().fill(Color.white.opacity(0.25)).frame(height: 1)
                NextMealLine(entry: entry)
                MoveBlock(entry: entry, compact: true)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.trailing, 112)   // the coach stands on the right
        default:
            VStack(alignment: .leading, spacing: 6) {
                VStack(alignment: .leading, spacing: 1) {
                    DayLine(day: entry.day)
                    PeriodLine(day: entry.day)
                }
                .padding(.trailing, 44)   // her face sits top right
                .minimumScaleFactor(0.8)
                Spacer(minLength: 0)
                MoveBlock(entry: entry, compact: true)
                Rectangle().fill(Color.white.opacity(0.25)).frame(height: 1)
                MealBlock(entry: entry, nameSize: 14)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}

extension WidgetFamily {
    var isAccessory: Bool {
        self == .accessoryInline || self == .accessoryCircular || self == .accessoryRectangular
    }
}

// ── Small widget: she picks what it shows ──

enum SmallShow: String, AppEnum {
    case calories, meal, workout, cycle
    static var typeDisplayRepresentation: TypeDisplayRepresentation { "Show" }
    static var caseDisplayRepresentations: [SmallShow: DisplayRepresentation] {
        [.calories: "Calories left", .meal: "Next meal", .workout: "Workout", .cycle: "Cycle day"]
    }
}

struct SmallConfig: WidgetConfigurationIntent {
    static var title: LocalizedStringResource { "Choose what to show" }
    static var description: IntentDescription { IntentDescription("Pick one thing for this widget.") }
    @Parameter(title: "Show", default: .calories) var show: SmallShow
}

struct SmallEntry: TimelineEntry {
    let date: Date
    let base: MenufiEntry
    let show: SmallShow
}

struct SmallProvider: AppIntentTimelineProvider {
    private let base = Provider()
    func placeholder(in context: Context) -> SmallEntry {
        SmallEntry(date: .now, base: base.placeholder(in: context), show: .calories)
    }
    func snapshot(for configuration: SmallConfig, in context: Context) async -> SmallEntry {
        let data = loadData()
        let e = data == nil ? base.placeholder(in: context) : entry(at: .now, data: data)
        return SmallEntry(date: .now, base: e, show: configuration.show)
    }
    func timeline(for configuration: SmallConfig, in context: Context) async -> Timeline<SmallEntry> {
        let t: Timeline<MenufiEntry> = await withCheckedContinuation { k in base.getTimeline(in: context) { k.resume(returning: $0) } }
        return Timeline(entries: t.entries.map { SmallEntry(date: $0.date, base: $0, show: configuration.show) }, policy: .atEnd)
    }
}

struct SmallWidgetView: View {
    let entry: SmallEntry
    var body: some View {
        let e = entry.base
        Group {
            switch entry.show {
            case .calories:
                VStack(alignment: .leading, spacing: 4) {
                    Kicker(text: "Today")
                    Spacer(minLength: 0)
                    CalBlock(cal: e.cal, big: 30)
                }
            case .meal:
                VStack(alignment: .leading, spacing: 4) {
                    DayLine(day: e.day).padding(.trailing, 44)
                    Spacer(minLength: 0)
                    MealBlock(entry: e, nameSize: 15)
                }
            case .workout:
                VStack(alignment: .leading, spacing: 4) {
                    DayLine(day: e.day).padding(.trailing, 44)
                    Spacer(minLength: 0)
                    MoveBlock(entry: e)
                }
            case .cycle:
                VStack(alignment: .leading, spacing: 2) {
                    if let d = e.day {
                        Kicker(text: "Day of your cycle")
                        Spacer(minLength: 0)
                        Text("\(d.day)").font(.system(size: 40, weight: .bold)).monospacedDigit()
                        Text(d.label).font(.system(size: 15, weight: .semibold)).lineLimit(1)
                        PeriodLine(day: d)
                    } else {
                        Kicker(text: "Cycle")
                        Spacer(minLength: 0)
                        Text("Add your last period in Menufi").font(.system(size: 13, weight: .medium)).opacity(0.85)
                    }
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .modifier(WidgetBackground(entry: e, showFace: entry.show == .meal || entry.show == .workout))
    }
}

struct MenufiSmallWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "MenufiSmall", intent: SmallConfig.self, provider: SmallProvider()) { entry in
            SmallWidgetView(entry: entry)
        }
        .configurationDisplayName("Pick one")
        .description("Calories left, your next meal, your workout or your cycle day. Touch and hold the widget, then Edit Widget to change it.")
        .supportedFamilies([.systemSmall])
    }
}

struct MenufiWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "MenufiWidget", provider: Provider()) { entry in
            MenufiWidgetView(entry: entry)
        }
        .configurationDisplayName("Your day")
        .description("Calories eaten and left, your next meal and today’s workout.")
        .supportedFamilies([.systemMedium, .accessoryRectangular, .accessoryCircular, .accessoryInline])
    }
}

@main
struct MenufiWidgetBundle: WidgetBundle {
    var body: some Widget {
        MenufiWidget()
        MenufiSmallWidget()
    }
}
