import XCTest

// Only Safari chrome may authorize an operation. No page queries or game identifiers.
@MainActor
final class Touch: XCTestCase {
    private let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
    private let env = ProcessInfo.processInfo.environment
    private let fm = FileManager.default
    private let view = CGRect(x: 0, y: 62, width: 402, height: 714)
    private var dir: URL!
    private lazy var address = safari.textFields["TabBarItemTitle"].firstMatch
    private struct Job: Decodable {
        let paths: [[Int]], count: Int, gap: Int, scale: Int
    }
    private enum Refusal: Error { case context, gesture, capture }
    private func file(_ name: String) -> URL { dir.appendingPathComponent(name) }

    private func alive() -> Bool {
        guard !fm.fileExists(atPath: file("stop").path),
              let stamp = try? fm.attributesOfItem(atPath: file("alive").path)[.modificationDate] as? Date
        else { return false }
        return stamp.timeIntervalSinceNow > -25
    }

    private func checkScreen(stopping: Bool = false) throws {
        guard stopping || alive(), XCUIDevice.shared.orientation == .portrait, safari.state == .runningForeground,
              let port = env["TOUCH_PORT"] else {
            print("Not in foreground portrait Safari")
            throw Refusal.context
        }
        let host = "127.0.0.1:" + port
        // Safari can elide the port. The operator requires the fresh document
        // and its same-origin entry request before enabling the client.
        let names = ["127.0.0.1", host, "http://" + host + "/showcase-zone-clean-room/",
                     host + "/showcase-zone-clean-room/"]
        // iOS 27.2 prefixes numeric addresses with a left-to-right mark.
        guard address.exists, let value = address.value as? String,
              names.contains(value.trimmingCharacters(in: CharacterSet(charactersIn: "\u{200e}"))) else {
            print("No matching Safari address")
            throw Refusal.context
        }
        let rect = address.frame
        guard rect.midY >= 785, rect.midY <= 849, rect.minY >= view.maxY - 1,
              rect.contains(CGPoint(x: 201, y: rect.midY)), !safari.alerts.firstMatch.exists,
              safari.state == .runningForeground, stopping || alive() else {
            print("Blocked Safari chrome", rect)
            throw Refusal.context
        }
    }

    private func photo(_ scale: Int) throws -> Data {
        try checkScreen()
        guard let image = XCUIScreen.main.screenshot().image.cgImage,
              image.width == 1206, image.height == 2622,
              let crop = image.cropping(to: view.applying(.init(scaleX: 3, y: 3))),
              safari.state == .runningForeground else { throw Refusal.capture }
        let format = UIGraphicsImageRendererFormat()
        format.scale = CGFloat(scale)
        format.opaque = true
        return UIGraphicsImageRenderer(size: view.size, format: format).pngData { _ in
            UIImage(cgImage: crop).draw(in: CGRect(origin: .zero, size: view.size))
        }
    }

    private func perform(_ paths: [[Int]]) throws {
        for p in paths {
            guard p.count == 7, [p[0], p[2]].allSatisfy({ (14...388).contains($0) }),
                  [p[1], p[3]].allSatisfy({ (6...706).contains($0) }),
                  (0...3000).contains(p[4]), (0...6000).contains(p[5]), (0...2000).contains(p[6])
            else { throw Refusal.gesture }
        }
        try checkScreen()
        if paths.count == 2 {
            #if TOUCH_PAIR
            guard pairedTouches(paths[0].map { NSNumber(value: $0) }, paths[1].map { NSNumber(value: $0) },
                                view.minY) else { throw Refusal.gesture }
            return
            #else
            throw Refusal.gesture
            #endif
        }
        let p = paths[0]
        let origin = safari.coordinate(withNormalizedOffset: .zero)
        func point(_ i: Int) -> XCUICoordinate {
            origin.withOffset(CGVector(dx: CGFloat(p[i]), dy: CGFloat(p[i+1]) + view.minY))
        }
        if p[4] == 0 {
            point(0).press(forDuration: Double(p[5]) / 1000)
        } else {
            let distance = hypot(Double(p[2]-p[0]), Double(p[3]-p[1]))
            let speed = XCUIGestureVelocity(rawValue: max(1, distance * 1000 / Double(p[4])))
            point(0).press(forDuration: Double(p[6]) / 1000, thenDragTo: point(2),
                           withVelocity: speed, thenHoldForDuration: Double(p[5]) / 1000)
        }
    }

    func testPlayer() throws {
        continueAfterFailure = false
        guard env["SIMULATOR_UDID"] == "6726756B-4FCF-4990-9950-D6D035B673D8",
              UserDefaults.standard.bool(forKey: "DisableDiagnosticScreenRecordings"),
              UserDefaults.standard.bool(forKey: "DisableDiagnosticScreenshots"),
              let root = env["TOUCH_DIR"], root.hasPrefix("/tmp/v4siminput/run-")
        else { throw Refusal.context }
        dir = URL(fileURLWithPath: root, isDirectory: true)
        try Data().write(to: file("ready"))
        var sawScreen = false
        defer {
            // The map doesn't pause combat. Follow the dedicated phone's Safari
            // teardown only on a requested stop while the same game is foreground.
            if sawScreen && fm.fileExists(atPath: file("stop").path),
               (try? checkScreen(stopping: true)) != nil { safari.terminate() }
        }
        while alive() {
            guard let bytes = try? Data(contentsOf: file("request")) else {
                RunLoop.current.run(until: Date(timeIntervalSinceNow: 0.04))
                continue
            }
            try fm.removeItem(at: file("request"))
            do {
                let job = try JSONDecoder().decode(Job.self, from: bytes)
                guard (1...8).contains(job.count), (0...2000).contains(job.gap),
                      job.paths.count <= 2, [1, 2].contains(job.scale) else { throw Refusal.gesture }
                if !job.paths.isEmpty {
                    guard sawScreen else { throw Refusal.gesture }
                    for i in 0..<job.count {
                        if i > 0 { Thread.sleep(forTimeInterval: Double(job.gap) / 1000) }
                        try perform(job.paths)
                    }
                    Thread.sleep(forTimeInterval: 0.14)
                }
                try autoreleasepool {
                    try photo(job.scale).write(to: file("reply"), options: .atomic)
                }
                sawScreen = true
            } catch Refusal.context where !sawScreen {
                try Data("Waiting for the game. Retry shot.".utf8).write(to: file("reply"), options: .atomic)
            } catch {
                print("Touch stopped", error)
                try Data("Stopped. Cannot confirm game screen or gesture.".utf8).write(to: file("reply"), options: .atomic)
                return
            }
        }
    }
}
