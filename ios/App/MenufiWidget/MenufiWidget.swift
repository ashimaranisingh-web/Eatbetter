import WidgetKit
import SwiftUI
import AppIntents

// Menufi widgets, in the app's dark style (design/DESIGN_SYSTEM.md).
// The app writes the data (MenufiPlugin.updateWidget) into the shared App
// Group as JSON: two weeks of days, so the widgets stay right even on days
// the app isn't opened, plus today's meals, workout and calories.
// This file reads that JSON exactly as before; anything new (phase colours,
// what matters now) is worked out here, so the app's data doesn't change.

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

extension MenufiEntry {
    /// The entry's time as an hour of the day, 13.5 = 1:30pm.
    var hour: Double {
        let c = Calendar.current.dateComponents([.hour, .minute], from: date)
        return Double(c.hour ?? 0) + Double(c.minute ?? 0) / 60
    }
}

// ── Design tokens ──
// Widgets are Swift and can't read design/tokens.css, so these mirror it.
// Change a value there, change it here.

enum Tok {
    static let card = Color(hex: "#0E0E10")             // --c-card
    static let line = Color.white.opacity(0.08)         // --c-line
    static let lineStrong = Color.white.opacity(0.14)   // --c-line-strong
    static let ink = Color.white                        // --c-ink
    static let ink2 = Color(hex: "#A1A1AA")             // --c-ink-2
    static let ink3 = Color(hex: "#8E8E93")             // --c-ink-3
    static let number: CGFloat = 40                     // --t-number (weight light)
    static let headline: CGFloat = 20                   // --t-headline
    static let title: CGFloat = 16                      // --t-title (weight medium)
    static let small: CGFloat = 14                      // --t-small
    static let tiny: CGFloat = 12                       // --t-tiny
    static let s1: CGFloat = 4, s2: CGFloat = 8, s3: CGFloat = 12, s4: CGFloat = 16   // --s-1 … --s-4
    static let dot: CGFloat = 8                         // phase dot
}

// BEGIN generated by scripts/gen-dot-colors.mjs from design/tokens.css. Don’t edit by hand.
/// The logo dot colours (--dot-*). The widget is always dark, so it uses .dark.
enum BrandDot {
    static let brand = (dark: Color(hex: "#FF3DA5"), light: Color(hex: "#E0238A"))
    static let period = (dark: Color(hex: "#E35D57"), light: Color(hex: "#C42B3C"))
    static let follicular = (dark: Color(hex: "#40C8FF"), light: Color(hex: "#0A8FC7"))
    static let ovulation = (dark: Color(hex: "#B8FF3C"), light: Color(hex: "#4C9400"))
    static let pms = (dark: Color(hex: "#A77BFF"), light: Color(hex: "#8457F0"))
}
// END generated

/// The four phases and their --ph-* colours. Signals only: the dot and the corner glow.
enum Phase {
    case period, follicular, ovulation, pms
    init?(label: String) {
        switch label.lowercased() {
        case "period", "menstrual": self = .period
        case "follicular": self = .follicular
        case "ovulation": self = .ovulation
        case "pms", "luteal": self = .pms
        default: return nil
        }
    }
    var color: Color {                                  // --dot-*-dark (same as --ph-* in dark mode)
        switch self {
        case .period: return BrandDot.period.dark
        case .follicular: return BrandDot.follicular.dark
        case .ovulation: return BrandDot.ovulation.dark
        case .pms: return BrandDot.pms.dark
        }
    }
    var core: Color {                                   // --ph-*-core, the bright centre of the glow
        switch self {
        case .period: return Color(hex: "#FF968C")
        case .follicular: return Color(hex: "#96E1FF")
        case .ovulation: return Color(hex: "#D6FF78")
        case .pms: return Color(hex: "#C8AFFF")
        }
    }
}

extension WidgetDay {
    var phase: Phase? { Phase(label: label) }
    /// From the phase name, so older saved data with the old colours still gets the new ones.
    var phaseColor: Color { phase?.color ?? Color(hex: color) }
    var glowCore: Color { phase?.core ?? Color(hex: color) }
}

extension Color {
    init(hex: String) {
        var v: UInt64 = 0
        Scanner(string: hex.replacingOccurrences(of: "#", with: "")).scanHexInt64(&v)
        self.init(red: Double((v >> 16) & 0xff) / 255, green: Double((v >> 8) & 0xff) / 255, blue: Double(v & 0xff) / 255)
    }
}

private extension Font {
    static func ui(_ size: CGFloat, _ weight: Font.Weight = .regular) -> Font { .system(size: size, weight: weight) }
    static let bigNumber = Font.system(size: Tok.number, weight: .light).monospacedDigit()
}

private func num(_ v: Int) -> String { NumberFormatter.localizedString(from: NSNumber(value: v), number: .decimal) }

// ── What matters now ──
// One score per card, 0–100. iOS uses it to rotate the Smart Stack, and the
// Smart option shows the highest, so the two always agree.

enum SmallShow: String, AppEnum {
    case smart, calories, meal, workout, cycle
    static var typeDisplayRepresentation: TypeDisplayRepresentation { "Show" }
    static var caseDisplayRepresentations: [SmallShow: DisplayRepresentation] {
        [.smart: "Smart: what matters now", .calories: "Calories left", .meal: "Next meal", .workout: "Workout", .cycle: "Cycle day"]
    }
}

func score(_ kind: SmallShow, _ e: MenufiEntry) -> Float {
    let h = e.hour
    switch kind {
    case .meal:
        guard let m = e.next else { return 0 }
        return h >= m.start - 0.75 && h < m.end ? 80 : 25           // from 45 min before the meal until it ends
    case .workout:
        let done = e.challenge?.done ?? e.workout?.done
        guard let done else { return 0 }
        if done { return 5 }
        return (6..<9).contains(h) || (16..<20).contains(h) ? 60 : 25 // usual workout hours
    case .calories:
        guard let c = e.cal, c.target > 0 else { return 0 }
        if c.left < 0 { return 60 }
        return h >= 19 ? 50 : 30                                     // the evening check-in
    case .cycle:
        guard let d = e.day else { return 0 }
        if d.day == 1 || (d.periodIn ?? 99) <= 2 { return 70 }       // period starting or due
        return d.phase == .ovulation ? 40 : 15
    case .smart:
        return 0
    }
}

/// The card Smart shows. On a tie the earlier one in this list wins.
func smartPick(_ e: MenufiEntry) -> SmallShow {
    [SmallShow.meal, .workout, .calories, .cycle].max { score($0, e) < score($1, e) } ?? .calories
}

// ── Timeline ──

struct KindEntry: TimelineEntry {
    let date: Date
    let base: MenufiEntry
    let show: SmallShow                     // never .smart: Smart is worked out per entry
    let relevance: TimelineEntryRelevance?
}

private func kindEntry(_ e: MenufiEntry, _ show: SmallShow) -> KindEntry {
    let shown = show == .smart ? smartPick(e) : show
    return KindEntry(date: e.date, base: e, show: shown, relevance: TimelineEntryRelevance(score: score(shown, e)))
}

/// An entry whenever something on a widget can change: 45 minutes before each
/// meal, when it starts and ends, at the usual workout and evening hours, and
/// at each midnight for the days the app sent.
private func timelineEntries() -> [MenufiEntry] {
    let data = loadData()
    let cal = Calendar.current, now = Date()
    var hours: [Double] = [6, 9, 16, 19, 20]
    for m in data?.meals ?? [] { hours += [m.start - 0.75, m.start, m.end] }
    var dates: Set<Date> = [now]
    for h in hours where h >= 0 && h < 24 {
        let minute = Int((h.truncatingRemainder(dividingBy: 1) * 60).rounded())
        if let t = cal.date(bySettingHour: Int(h), minute: minute, second: 0, of: now), t > now { dates.insert(t) }
    }
    var midnight = cal.startOfDay(for: now)
    for _ in 0..<14 {
        midnight = cal.date(byAdding: .day, value: 1, to: midnight)!
        dates.insert(midnight)
    }
    return dates.sorted().map { entry(at: $0, data: data) }
}

let sampleEntry = MenufiEntry(date: .now,
    day: WidgetDay(d: "", day: 14, label: "Ovulation", color: "#B8FF3C", deep: "#000000", periodIn: 15),
    next: WidgetMeal(slot: "Lunch", time: "1–2pm", start: 13, end: 14, name: "Dal, rice and greens", detail: "About 450 cal", logged: false),
    allLogged: false,
    workout: WidgetWorkout(name: "45 min strength", detail: "About 270 cal", done: false, guess: false),
    cal: WidgetCal(eaten: 860, burned: 0, target: 2100, left: 1240))

struct KindProvider: TimelineProvider {
    let show: SmallShow
    func placeholder(in context: Context) -> KindEntry { kindEntry(sampleEntry, show) }
    func getSnapshot(in context: Context, completion: @escaping (KindEntry) -> Void) {
        let data = loadData()
        completion(kindEntry(data == nil ? sampleEntry : entry(at: .now, data: data), show))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<KindEntry>) -> Void) {
        completion(Timeline(entries: timelineEntries().map { kindEntry($0, show) }, policy: .atEnd))
    }
}

struct SmallConfig: WidgetConfigurationIntent {
    static var title: LocalizedStringResource { "Choose what to show" }
    static var description: IntentDescription { IntentDescription("Smart shows what matters now, or pick one thing.") }
    @Parameter(title: "Show", default: .smart) var show: SmallShow
}

struct SmallProvider: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> KindEntry { kindEntry(sampleEntry, .smart) }
    func snapshot(for configuration: SmallConfig, in context: Context) async -> KindEntry {
        let data = loadData()
        return kindEntry(data == nil ? sampleEntry : entry(at: .now, data: data), configuration.show)
    }
    func timeline(for configuration: SmallConfig, in context: Context) async -> Timeline<KindEntry> {
        Timeline(entries: timelineEntries().map { kindEntry($0, configuration.show) }, policy: .atEnd)
    }
}

// ── Pieces ──

struct PhaseDot: View {
    let color: Color
    var body: some View { Circle().fill(color).frame(width: Tok.dot, height: Tok.dot) }
}

/// The small line on top: phase dot, cycle day and phase.
struct DayLine: View {
    let day: WidgetDay?
    var body: some View {
        HStack(spacing: Tok.s2) {
            if let d = day {
                PhaseDot(color: d.phaseColor)
                Text("Day \(d.day) · \(d.label)")
            } else {
                PhaseDot(color: BrandDot.brand.dark)    // no cycle data: the brand pink, like the logo
                Text("Menufi")
            }
        }
        .font(.ui(Tok.tiny)).foregroundStyle(Tok.ink2).lineLimit(1)
    }
}

/// A small label above a value, in sentence case.
struct Caption: View {
    let text: String
    var body: some View { Text(text).font(.ui(Tok.tiny)).foregroundStyle(Tok.ink3).lineLimit(1) }
}

struct Bar: View {
    let fraction: Double
    var body: some View {
        GeometryReader { g in
            ZStack(alignment: .leading) {
                RoundedRectangle(cornerRadius: 2).fill(Tok.lineStrong)
                RoundedRectangle(cornerRadius: 2).fill(Tok.ink)
                    .frame(width: g.size.width * min(1, max(0, fraction)))
            }
        }
        .frame(height: Tok.s1)
    }
}

/// Calories: what's left as the one big number, then a bar and eaten · target.
struct CalBlock: View {
    let cal: WidgetCal?
    var body: some View {
        VStack(alignment: .leading, spacing: Tok.s1) {
            if let c = cal, c.target > 0 {
                Text(num(abs(c.left))).font(.bigNumber).foregroundStyle(Tok.ink).lineLimit(1).minimumScaleFactor(0.7)
                Text(c.left < 0 ? "cal over" : "cal left").font(.ui(Tok.small)).foregroundStyle(Tok.ink2)
                Bar(fraction: Double(c.eaten) / Double(max(1, c.target + c.burned)))
                Text("\(num(c.eaten)) eaten · \(num(c.target)) target")
                    .font(.ui(Tok.tiny)).foregroundStyle(Tok.ink3).lineLimit(1).minimumScaleFactor(0.8)
            } else {
                Caption(text: "Calories")
                Text("Open Menufi to set your target").font(.ui(Tok.small)).foregroundStyle(Tok.ink2)
            }
        }
    }
}

struct MealBlock: View {
    let entry: MenufiEntry
    var lines = 3
    var detail = true
    var body: some View {
        VStack(alignment: .leading, spacing: Tok.s1) {
            if let m = entry.next {
                Caption(text: m.time.isEmpty ? "Next · \(m.slot)" : "\(m.slot) · \(m.time)")
                Text(m.name).font(.ui(Tok.title, .medium)).foregroundStyle(Tok.ink).lineLimit(lines).minimumScaleFactor(0.85)
                if detail, let d = m.detail { Text(d).font(.ui(Tok.tiny)).foregroundStyle(Tok.ink2).lineLimit(1) }
            } else if entry.allLogged {
                Caption(text: "Food")
                Text("All meals logged").font(.ui(Tok.title, .medium)).foregroundStyle(Tok.ink)
            } else {
                Caption(text: "Food")
                Text("Open Menufi for today’s meals").font(.ui(Tok.small)).foregroundStyle(Tok.ink2)
            }
        }
    }
}

/// Today's challenge if she has one, otherwise today's workout.
struct MoveBlock: View {
    let entry: MenufiEntry
    var lines = 3
    var detail = true
    var body: some View {
        VStack(alignment: .leading, spacing: Tok.s1) {
            if let c = entry.challenge {
                Caption(text: c.done ? "Challenge · done" : "Today’s challenge")
                Text(c.name).font(.ui(Tok.title, .medium)).foregroundStyle(c.done ? Tok.ink2 : Tok.ink).lineLimit(lines).minimumScaleFactor(0.85)
            } else if let w = entry.workout {
                Caption(text: w.done ? "Workout · done" : (w.guess == true ? "Suggested workout" : "Workout today"))
                Text(w.name).font(.ui(Tok.title, .medium)).foregroundStyle(w.done ? Tok.ink2 : Tok.ink).lineLimit(lines).minimumScaleFactor(0.85)
                if detail, let d = w.detail { Text(d).font(.ui(Tok.tiny)).foregroundStyle(Tok.ink2).lineLimit(1) }
            } else {
                Caption(text: "Workout")
                Text("Open Menufi for a workout").font(.ui(Tok.small)).foregroundStyle(Tok.ink2)
            }
        }
    }
}

struct CycleBlock: View {
    let day: WidgetDay?
    var body: some View {
        VStack(alignment: .leading, spacing: Tok.s1) {
            if let d = day {
                HStack(spacing: Tok.s2) {
                    PhaseDot(color: d.phaseColor)
                    Text(d.label).font(.ui(Tok.small)).foregroundStyle(Tok.ink)
                }
                Spacer(minLength: 0)
                Caption(text: "Day of your cycle")
                Text("\(d.day)").font(.bigNumber).foregroundStyle(Tok.ink)
                if let p = d.periodIn, p > 0 {
                    Text(d.phase == .period ? "Next period in \(p) days" : p == 1 ? "Period due tomorrow" : "Period in \(p) days")
                        .font(.ui(Tok.tiny)).foregroundStyle(Tok.ink2).lineLimit(1).minimumScaleFactor(0.85)
                }
            } else {
                Caption(text: "Cycle")
                Spacer(minLength: 0)
                Text("Add your last period in Menufi").font(.ui(Tok.small)).foregroundStyle(Tok.ink2)
            }
        }
    }
}

/// Card background: --c-card, a hairline border and the phase glow in the top corner.
struct Backdrop: View {
    let day: WidgetDay?
    var body: some View {
        GeometryReader { g in
            ZStack {
                Tok.card
                if let d = day {
                    RadialGradient(stops: [
                        .init(color: d.glowCore.opacity(0.42), location: 0),
                        .init(color: d.phaseColor.opacity(0.20), location: 0.18),
                        .init(color: d.phaseColor.opacity(0.05), location: 0.42),
                        .init(color: .clear, location: 0.65),
                    ], center: .topTrailing, startRadius: 0, endRadius: max(g.size.width, g.size.height))
                }
                ContainerRelativeShape().strokeBorder(Tok.line, lineWidth: 1)
            }
        }
    }
}

// ── Sizes ──

struct SmallView: View {
    let show: SmallShow
    let entry: MenufiEntry
    var body: some View {
        Group {
            switch show {
            case .cycle:
                CycleBlock(day: entry.day)
            case .calories:
                VStack(alignment: .leading, spacing: 0) { DayLine(day: entry.day); Spacer(minLength: Tok.s2); CalBlock(cal: entry.cal) }
            case .meal:
                VStack(alignment: .leading, spacing: 0) { DayLine(day: entry.day); Spacer(minLength: Tok.s2); MealBlock(entry: entry) }
            case .workout, .smart:
                VStack(alignment: .leading, spacing: 0) { DayLine(day: entry.day); Spacer(minLength: Tok.s2); MoveBlock(entry: entry) }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

/// "Your day": calories on the left; next meal and workout on the right.
struct MediumView: View {
    let entry: MenufiEntry
    var body: some View {
        HStack(alignment: .top, spacing: Tok.s4) {
            VStack(alignment: .leading, spacing: 0) {
                DayLine(day: entry.day)
                Spacer(minLength: Tok.s2)
                CalBlock(cal: entry.cal)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            Rectangle().fill(Tok.line).frame(width: 1)
            VStack(alignment: .leading, spacing: 0) {
                MealBlock(entry: entry, lines: 2, detail: false)
                Spacer(minLength: Tok.s3)
                MoveBlock(entry: entry, lines: 2, detail: false)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
    }
}

// Lock Screen: iOS tints these itself, so they use the system's colour.

struct InlineView: View {
    let entry: MenufiEntry
    var body: some View {
        if let c = entry.cal, c.target > 0, let m = entry.next {
            Text("\(num(abs(c.left))) cal \(c.left < 0 ? "over" : "left") · \(m.slot) next")
        } else if let c = entry.cal, c.target > 0 {
            Text("\(num(abs(c.left))) cal \(c.left < 0 ? "over" : "left")")
        } else if let d = entry.day {
            Text("Day \(d.day) · \(d.label)")
        } else {
            Text("Menufi")
        }
    }
}

struct CircularView: View {
    let entry: MenufiEntry
    var body: some View {
        if let c = entry.cal, c.target > 0 {
            Gauge(value: Double(min(c.eaten, c.target + c.burned)), in: 0...Double(max(1, c.target + c.burned))) {
                Text("cal")
            } currentValueLabel: {
                VStack(spacing: 0) {
                    Text(num(abs(c.left))).font(.ui(Tok.small, .medium)).monospacedDigit().minimumScaleFactor(0.6)
                    Text(c.left < 0 ? "over" : "left").font(.ui(Tok.tiny)).minimumScaleFactor(0.8)
                }
            }
            .gaugeStyle(.accessoryCircularCapacity)
        } else if let d = entry.day {
            VStack(spacing: 0) {
                Text("\(d.day)").font(.ui(Tok.headline, .medium)).monospacedDigit()
                Text("day").font(.ui(Tok.tiny))
            }
        } else {
            Text("Menufi").font(.ui(Tok.tiny))
        }
    }
}

struct RectView: View {
    let entry: MenufiEntry
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Group {
                if let c = entry.cal, c.target > 0 { Text("\(num(abs(c.left))) cal \(c.left < 0 ? "over" : "left")").monospacedDigit() }
                else if let d = entry.day { Text("Day \(d.day) · \(d.label)") }
                else { Text("Menufi") }
            }
            .font(.ui(Tok.title, .medium))
            Group {
                if let m = entry.next { Text("\(m.slot) · \(m.name)") }
                else if entry.allLogged { Text("All meals logged") }
                else { Text("Open Menufi for meals") }
                if let c = entry.challenge { Text(c.done ? "Done · \(c.name)" : c.name) }
                else if let w = entry.workout { Text(w.done ? "Done · \(w.name)" : w.name) }
            }
            .font(.ui(Tok.small))
        }
        .lineLimit(1)
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

// ── Widgets ──

extension WidgetFamily {
    var isAccessory: Bool {
        self == .accessoryInline || self == .accessoryCircular || self == .accessoryRectangular
    }
}

struct YourDayView: View {
    @Environment(\.widgetFamily) var family
    let entry: KindEntry
    var body: some View {
        Group {
            switch family {
            case .accessoryInline: InlineView(entry: entry.base)
            case .accessoryCircular: CircularView(entry: entry.base)
            case .accessoryRectangular: RectView(entry: entry.base)
            default: MediumView(entry: entry.base)
            }
        }
        .containerBackground(for: .widget) {
            if family.isAccessory { Color.clear } else { Backdrop(day: entry.base.day) }
        }
    }
}

struct SmallWidgetView: View {
    let entry: KindEntry
    var body: some View {
        SmallView(show: entry.show, entry: entry.base)
            .containerBackground(for: .widget) { Backdrop(day: entry.base.day) }
    }
}

// Kinds "MenufiWidget" and "MenufiSmall" keep their names so widgets already
// on people's screens keep working.

struct MenufiWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "MenufiWidget", provider: KindProvider(show: .smart)) { YourDayView(entry: $0) }
            .configurationDisplayName("Your day")
            .description("Calories left, your next meal and today’s workout.")
            .supportedFamilies([.systemMedium, .accessoryRectangular, .accessoryCircular, .accessoryInline])
    }
}

struct MenufiSmallWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "MenufiSmall", intent: SmallConfig.self, provider: SmallProvider()) { SmallWidgetView(entry: $0) }
            .configurationDisplayName("Smart")
            .description("Shows what matters now: your next meal, workout, calories or cycle day. Touch and hold, then Edit Widget to pick one.")
            .supportedFamilies([.systemSmall])
    }
}

private func oneThing(_ kind: String, _ show: SmallShow, _ name: String, _ about: String) -> some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: KindProvider(show: show)) { SmallWidgetView(entry: $0) }
        .configurationDisplayName(name)
        .description(about)
        .supportedFamilies([.systemSmall])
}

struct CycleWidget: Widget {
    var body: some WidgetConfiguration { oneThing("MenufiCycle", .cycle, "Cycle", "Your cycle day, phase and when your period is due.") }
}
struct NextMealWidget: Widget {
    var body: some WidgetConfiguration { oneThing("MenufiMeal", .meal, "Next meal", "What to eat next, and when.") }
}
struct CaloriesWidget: Widget {
    var body: some WidgetConfiguration { oneThing("MenufiCalories", .calories, "Calories", "Calories left today, with eaten and target.") }
}
struct WorkoutWidget: Widget {
    var body: some WidgetConfiguration { oneThing("MenufiWorkout", .workout, "Workout", "Today’s workout or challenge.") }
}

@main
struct MenufiWidgetBundle: WidgetBundle {
    var body: some Widget {
        MenufiWidget()
        MenufiSmallWidget()
        CycleWidget()
        NextMealWidget()
        CaloriesWidget()
        WorkoutWidget()
    }
}
