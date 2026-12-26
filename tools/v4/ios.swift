import XCTest

// Built only in a temporary project with a single, pinned simulator destination.
@MainActor
final class CF4: XCTestCase {
    private let device = XCUIDevice.shared
    private let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
    private let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    private let webapp = XCUIApplication(bundleIdentifier: "com.apple.webapp")
    #if CF4_CANDIDATE
    private let iconName = "CF4 Candidate"
    #else
    private let iconName = "CRATEFALL"
    #endif

    private func capture(_ name: String) {
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = name
        shot.lifetime = .keepAlways
        add(shot)
    }

    private func marker(_ app: XCUIApplication, _ prefix: String) -> XCUIElement {
        app.webViews.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "CF4 " + prefix)).firstMatch
    }

    private func expect(_ element: XCUIElement, _ label: String, timeout: Double = 14) throws {
        if !element.waitForExistence(timeout: timeout) {
            capture("Missing " + label)
            throw NSError(domain: "CF4", code: 1, userInfo: [NSLocalizedDescriptionKey: label])
        }
    }

    private func enter(_ app: XCUIApplication, _ mode: String) throws {
        if marker(app, mode + " portrait play").exists { return }
        try expect(marker(app, mode + " portrait title"), mode + " title", timeout: 75)
        let start = app.webViews.staticTexts.matching(
            NSPredicate(format: "label BEGINSWITH[c] 'Enter Brasswick' OR label BEGINSWITH[c] 'Continue'")
        ).firstMatch
        try expect(start, "Safe start or continue button")
        start.tap()
        try expect(marker(app, mode + " portrait play"), mode + " started", timeout: 40)
        let skip = app.webViews.buttons["Hold to skip this scene"].firstMatch
        if skip.waitForExistence(timeout: 2) {
            XCTAssertTrue(skip.waitForNonExistence(timeout: 40), "Opening film still intercepts input")
        }
    }

    private func exercise(_ app: XCUIApplication, _ mode: String) throws {
        try enter(app, mode)
        #if CF4_LAPS
        let result = marker(app, "laps ")
        try expect(result, mode + " lap checkpoints", timeout: 210)
        XCTAssertEqual(result.label, "CF4 laps complete")
        capture(mode + " lap return")
        #else
        #if CF4_SOAK
        // Six five-minute blocks per mode. Never use wall time as evidence:
        // the report also requires 30 minutes of foreground frame intervals.
        let blocks = 6, repetitions = 10, spacing = 30.0
        #elseif CF4_REHEARSE
        let blocks = 2, repetitions = 2, spacing = 5.0
        #else
        let blocks = 2, repetitions = 1, spacing = 0.0
        #endif
        for block in 0..<blocks {
            let portrait = block.isMultiple(of: 2)
            let orientation: UIDeviceOrientation = portrait ? .portrait : .landscapeLeft
            let form = portrait ? "portrait" : "landscape"
            device.orientation = orientation
            let label = mode + " " + form + " play"
            try expect(marker(app, label), label)
            let view = app.webViews.firstMatch
            XCTAssertEqual(view.frame.width > view.frame.height, form == "landscape")
            // Safari's bars and HUD occlude the full WebView. Use the primary
            // melee action, a 76 pt portrait / 72 pt landscape button.
            Thread.sleep(forTimeInterval: 0.6)
            let diameter: CGFloat = form == "portrait" ? 76 : 72
            for turn in 0..<repetitions {
                let deadline = ProcessInfo.processInfo.systemUptime + spacing
                try tapAction(view, diameter)
                try expect(marker(app, label + " pair"), label + " simultaneous trusted touches")
                if turn == 0 { capture(label + " block " + String(block + 1)) }
                // Wait for a neutral sample before the next tap or rotation.
                Thread.sleep(forTimeInterval: max(2.3, deadline - ProcessInfo.processInfo.systemUptime))
            }
            #if CF4_DRIVE
            if mode == "installed" && portrait { try tapLowerButtons(view) }
            #endif
        }
        device.orientation = .portrait
        try expect(marker(app, mode + " portrait play pair"), mode + " turned back")
        Thread.sleep(forTimeInterval: 2.3)
        device.press(.home)
        XCTAssertTrue(springboard.wait(for: .runningForeground, timeout: 10))
        Thread.sleep(forTimeInterval: 2)
        if mode == "installed" { try openIcon() } else { safari.activate() }
        try expect(marker(app, mode + " portrait play pair"), mode + " resumed without a reload")
        Thread.sleep(forTimeInterval: 2.3)
        capture(mode + " resumed")
        #if CF4_DRIVE
        if mode == "installed" { try tapLowerButtons(app.webViews.firstMatch) }
        #endif
        #endif
    }

    private func buttons(_ node: XCUIElementSnapshot) -> [XCUIElementSnapshot] {
        (node.elementType == .button ? [node] : []) + node.children.flatMap(buttons)
    }

    #if CF4_DRIVE
    private func tapLowerButtons(_ view: XCUIElement) throws {
        // Resolve each tap again in case the interaction prompt has changed.
        for slot in 0..<2 {
            let snapshot = buttons(try view.snapshot())
            let lower = snapshot.indices.filter {
                let rect = snapshot[$0].frame
                return abs(rect.width - 50) <= 1 && abs(rect.height - 50) <= 1
            }.sorted { snapshot[$0].frame.midY > snapshot[$1].frame.midY }
            XCTAssertGreaterThanOrEqual(lower.count, 2)
            let index = lower[slot]
            let action = view.buttons.element(boundBy: index)
            XCTAssertEqual(action.frame, snapshot[index].frame, "Bottom button moved")
            action.tap()
            Thread.sleep(forTimeInterval: 2.3)
        }
    }
    #endif

    private func tapAction(_ view: XCUIElement, _ diameter: CGFloat) throws {
        // The HUD can remove a prompt while we inspect it. Enumerate
        // one snapshot, then recheck just the selected live button.
        let snapshot = buttons(try view.snapshot())
        let actions = snapshot.indices.filter {
            let rect = snapshot[$0].frame
            return abs(rect.width - diameter) <= 1 && abs(rect.height - diameter) <= 1
        }
        XCTAssertEqual(actions.count, 1, "Expected a unique primary action")
        let index = try XCTUnwrap(actions.first)
        let action = view.buttons.element(boundBy: index)
        XCTAssertEqual(action.frame, snapshot[index].frame, "Primary action moved")
        action.twoFingerTap()
    }

    private var icon: XCUIElement { springboard.icons[iconName] }

    private func openIcon() throws {
        try expect(icon, iconName + " home icon")
        icon.tap()
        XCTAssertTrue(webapp.wait(for: .runningForeground, timeout: 15))
    }

    private func share(_ state: String) throws {
        try expect(marker(safari, "safari portrait " + state), "Local preview before Share", timeout: 75)
        let share = safari.buttons["Share"].firstMatch
        if !share.exists {
            let more = safari.buttons["MoreMenuButton"].firstMatch
            try expect(more, "Safari Page Menu")
            more.tap()
        }
        try expect(share, "Safari Share")
        print("CF4 Share tap", Date().timeIntervalSince1970)
        share.tap()
    }

    private func install() throws {
        try share("title")
        let action = safari.descendants(matching: .any).matching(
            NSPredicate(format: "label == 'Add to Home Screen'")
        ).firstMatch
        let expand = safari.descendants(matching: .any).matching(
            NSPredicate(format: "label == 'View More'")
        ).firstMatch
        if expand.waitForExistence(timeout: 4) && !(action.exists && action.isHittable) { expand.tap() }
        for _ in 0..<3 {
            if action.waitForExistence(timeout: 2) && action.isHittable { break }
            let sheet = safari.sheets.firstMatch
            guard sheet.exists else { break }
            sheet.swipeUp()
        }
        try expect(action, "Share sheet Add to Home Screen")
        action.tap()
        let add = safari.buttons["Add"].firstMatch
        try expect(add, "Add confirmation")
        // The Add button appears disabled while iOS loads the manifest.
        let name = safari.textFields.matching(
            NSPredicate(format: "value BEGINSWITH[c] 'CRATEFALL'")
        ).firstMatch
        try expect(name, "New web clip name")
        #if CF4_CANDIDATE
        // Distinguish the two localhost origins without editing the manifest
        // or renaming an existing web clip.
        let title = try XCTUnwrap(name.value as? String)
        name.tap()
        name.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: title.count) + iconName)
        try expect(safari.textFields.matching(NSPredicate(format: "value == %@", iconName)).firstMatch,
                   "Candidate web clip name")
        #else
        XCTAssertEqual(name.value as? String, iconName)
        #endif
        XCTAssertTrue(add.isEnabled)
        capture("Install sheet")
        // Leave Open as Web App and all other system preferences untouched.
        add.tap()
        try expect(icon, iconName + " after installation")
    }

    func testLocalGame() throws {
        continueAfterFailure = false
        guard ProcessInfo.processInfo.environment["SIMULATOR_UDID"] == "6726756B-4FCF-4990-9950-D6D035B673D8" else {
            XCTFail("Expected dedicated cratefall-17-pro")
            return
        }
        let original = device.orientation
        defer { device.orientation = original }
        device.orientation = .portrait
        #if CF4_SHARE_CONTROL
        safari.activate()
        try share("control")
        try expect(safari.descendants(matching: .any).matching(
            NSPredicate(format: "label == 'View More'")
        ).firstMatch, "Control Share sheet")
        Thread.sleep(forTimeInterval: 3)
        capture("Control Share")
        safari.terminate()
        #else
        // Share before starting audio and gameplay. Safari can otherwise
        // keep XCTest waiting for its tab animations between every action.
        device.press(.home)
        XCTAssertTrue(springboard.wait(for: .runningForeground, timeout: 10))
        let hasIcon = icon.exists
        safari.activate()
        #if CF4_INSTALL
        XCTAssertFalse(hasIcon, "Use a fresh test port for installation")
        try install()
        safari.terminate()
        #else
        #if CF4_DRIVE || CF4_SOAK || CF4_REHEARSE || CF4_RECOVER || CF4_LAPS
        XCTAssertTrue(hasIcon, "Install this isolated origin before driving it")
        #else
        if !hasIcon {
            try install()
            safari.activate()
        }
        #endif
        #if CF4_RECOVER
        try expect(marker(safari, "safari portrait title"), "Recovery origin", timeout: 75)
        #else
        try exercise(safari, "safari")
        #endif
        device.press(.home)
        XCTAssertTrue(springboard.wait(for: .runningForeground, timeout: 10))
        // Each mode has completed its own background/return cycle before
        // teardown. Avoid keeping two game renderers alive on the simulator.
        safari.terminate()
        try openIcon()
        #if CF4_RECOVER
        try enter(webapp, "installed")
        try expect(marker(webapp, "installed portrait title"), "Title after injected loss", timeout: 100)
        capture("Recovered title")
        try enter(webapp, "installed")
        Thread.sleep(forTimeInterval: 4)
        capture("Continued after reload")
        #else
        try exercise(webapp, "installed")
        #endif
        webapp.terminate()
        #endif
        #endif
    }
}
