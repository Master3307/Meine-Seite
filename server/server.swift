// Spielserver für „Was Justus zockt“
//
// Nimmt Verbindungen nur von diesem Mac an (127.0.0.1, der Cloudflare-Tunnel reicht sie durch),
// prüft sie und gibt die Nachrichten an die Spielregeln weiter. Die Regeln sind JavaScript und
// liegen im Programmordner: dieselben Dateien wie auf der Seite, dazu raeume.js und konten.js.
//
// Konten: Passwörter kommen nur hier an und werden mit PBKDF2-HMAC-SHA256 (600.000 Runden,
// eigenes Salz je Konto) gerechnet, auf einer eigenen Reihe, damit das Spiel nicht ruckelt.
// Die Regeln bekommen nur das Ergebnis. Anmeldeschlüssel speichern sie nur als SHA-256.
//
// Bauen und einrichten: ./einrichten.sh

import CommonCrypto
import CryptoKit
import Foundation
import JavaScriptCore
import Network

// MARK: - Einstellungen

enum Grenzen {
    static let leitungen = 80  // gleichzeitig offene Verbindungen
    static let jeAnschluss = 12  // davon höchstens so viele von einem Internetanschluss
    static let nachricht = 2048  // Bytes je Nachricht
    static let proSekunde = 70.0  // Nachrichten pro Sekunde auf Dauer
    static let vorrat = 140.0  // kurzzeitig erlaubter Schwung
    static let stau = 600 * 1024  // so viel darf auf eine langsame Leitung warten
    static let kopf = 16 * 1024  // Größe einer HTTP-Anfrage
    static let stille = 40.0  // Sekunden ohne Lebenszeichen
    static let datei = 4 << 20  // Größe eines Spielstands
    static let zeilen = 200  // Meldungen der Regeln pro Stunde, damit das Protokoll klein bleibt
    static let protokoll = 2 << 20  // ab dieser Größe fängt das Protokoll beim Start von vorn an
    static let haengt = 20.0  // Sekunden ohne Antwort, dann startet der Server neu
    static let koerper = 4096  // Größe einer Anfrage an /konto
    static let konten = 8 << 20  // Größe der Kontendatei
    static let rechner = 2  // so viele Passwörter gleichzeitig
    static let rechenStau = 8  // so viele dürfen warten, sonst heißt es: später nochmal
    static let antwortZeit = 15.0  // so lange darf eine Kontoanfrage dauern
}

/// PBKDF2-HMAC-SHA256, 32 Bytes. Läuft nicht auf der Spielreihe.
func pbkdf2(_ pw: String, _ salt: [UInt8], _ runden: Int) -> [UInt8]? {
    var aus = [UInt8](repeating: 0, count: 32)
    let p = Array(pw.utf8)
    guard !p.isEmpty, p.count <= 512 else { return nil }
    let r = p.withUnsafeBufferPointer { pp in
        pp.baseAddress!.withMemoryRebound(to: CChar.self, capacity: p.count) { cp in
            CCKeyDerivationPBKDF(
                CCPBKDFAlgorithm(kCCPBKDF2), cp, p.count, salt, salt.count,
                CCPseudoRandomAlgorithm(kCCPRFHmacAlgSHA256), UInt32(runden), &aus, aus.count)
        }
    }
    return r == kCCSuccess ? aus : nil
}

/// Base64 ohne + / =, passt in JSON und Adressen
func b64url(_ d: [UInt8]) -> String {
    Data(d).base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_")
        .replacingOccurrences(of: "=", with: "")
}

/// Vergleich in immer gleicher Zeit, damit die Dauer nichts verrät
func gleich(_ a: String, _ b: String) -> Bool {
    let x = Array(a.utf8), y = Array(b.utf8)
    guard x.count == y.count else { return false }
    var d: UInt8 = 0
    for i in 0..<x.count { d |= x[i] ^ y[i] }
    return d == 0
}

let statusText = [
    200: "200 OK", 201: "201 Created", 204: "204 No Content", 400: "400 Bad Request", 401: "401 Unauthorized",
    403: "403 Forbidden", 404: "404 Not Found", 409: "409 Conflict", 410: "410 Gone", 413: "413 Content Too Large",
    415: "415 Unsupported Media Type", 422: "422 Unprocessable Content", 429: "429 Too Many Requests",
    500: "500 Internal Server Error", 503: "503 Service Unavailable",
]

struct Optionen {
    var port: UInt16 = 8787
    var programm = URL(fileURLWithPath: ".")
    var daten = URL(fileURLWithPath: "daten")
    var herkunft: Set<String> = ["https://justusswf-glitch.github.io"]

    init(_ args: [String]) {
        var i = 1
        while i + 1 < args.count {
            let wert = args[i + 1]
            switch args[i] {
            case "--port": port = UInt16(wert) ?? port
            case "--programm": programm = URL(fileURLWithPath: wert, isDirectory: true)
            case "--daten": daten = URL(fileURLWithPath: wert, isDirectory: true)
            case "--auch-erlauben": herkunft.insert(wert)
            default: break
            }
            i += 2
        }
    }
}

func log(_ text: String) {
    let f = DateFormatter()
    f.locale = Locale(identifier: "de_DE")
    f.dateFormat = "yyyy-MM-dd HH:mm:ss"
    print("\(f.string(from: Date()))  \(text)")
    fflush(stdout)
}

/// Bei IPv6 hat ein Internetanschluss sehr viele Adressen, darum zählt dort nur der vordere Teil
func anschluss(_ ip: String) -> String {
    guard let v6 = IPv6Address(ip) else { return ip }
    return v6.rawValue.prefix(8).map { String($0, radix: 16) }.joined(separator: ":")
}

func sekunden() -> Double { Double(DispatchTime.now().uptimeNanoseconds) / 1e9 }

// MARK: - Eine Verbindung

final class Leitung {
    let nr: Int
    let draht: NWConnection
    var puffer: [UInt8] = []
    var teil: [UInt8]?  // angefangene Nachricht, die in Stücken kommt
    var anschluss = ""  // nur im Arbeitsspeicher, für das Limit je Anschluss
    var spielt = false  // WebSocket-Handschlag fertig
    var wartet = false  // Kontoanfrage: die Antwort kommt gleich
    var fuer: String?  // erlaubte Herkunft für die Antwort
    var zu = false
    var stau = 0
    var vorrat = Grenzen.vorrat
    var gefuellt = sekunden()
    var zuletzt = sekunden()

    init(_ nr: Int, _ draht: NWConnection) {
        self.nr = nr
        self.draht = draht
    }
}

// MARK: - Server

final class Server {
    let o: Optionen
    let reihe = DispatchQueue(label: "spiel", qos: .userInteractive)  // alles läuft nacheinander auf dieser Reihe
    var leitungen: [Int: Leitung] = [:]
    var naechste = 1
    var horcher: NWListener?
    var uhr: DispatchSourceTimer?
    var putzer: DispatchSourceTimer?
    var wach: NSObjectProtocol?
    var letzterTakt = 0.0
    var fehler = 0
    var zeilen = 0
    var stunde = 0.0
    var js: JSContext!
    var dienst: JSValue!
    var rechnend = 0  // Passwörter in Arbeit oder wartend, nur auf der Reihe benutzt
    let rechner: OperationQueue = {
        let q = OperationQueue()
        q.maxConcurrentOperationCount = Grenzen.rechner
        q.qualityOfService = .utility
        return q
    }()

    init(_ o: Optionen) { self.o = o }

    // MARK: Spielregeln laden

    func ladeRegeln() {
        js = JSContext()
        js.exceptionHandler = { [weak self] _, e in
            let wo = e?.objectForKeyedSubscript("stack")?.toString() ?? ""
            self?.fehler += 1
            self?.melde("Fehler in den Regeln: \(e?.toString() ?? "?") \(wo)")
        }
        let wirt = JSValue(newObjectIn: js)!
        let sende: @convention(block) (Int, String) -> Void = { [weak self] nr, text in self?.sende(nr, text) }
        let trenne: @convention(block) (Int, Int) -> Void = { [weak self] nr, code in
            if let l = self?.leitungen[nr] { self?.trenne(l, UInt16(code)) }
        }
        let schreibe: @convention(block) (String) -> Void = { [weak self] in self?.melde($0) }
        let lade: @convention(block) (String) -> String? = { [weak self] name in self?.lade(name) }
        let speichere: @convention(block) (String, String) -> Bool = { [weak self] name, text in
            self?.speichere(name, text) ?? false
        }
        let takt: @convention(block) (Int) -> Void = { [weak self] ms in self?.takt(ms) }
        let zeit: @convention(block) () -> Double = { sekunden() * 1000 }
        let antwort: @convention(block) (Int, Int, String) -> Void = { [weak self] nr, code, text in
            self?.kontoAntwort(nr, code, text)
        }
        let hash: @convention(block) (String, String, Int, Int) -> Bool = { [weak self] pw, salz, runden, id in
            self?.rechne(pw, salz, runden, id) ?? false
        }
        let zufall: @convention(block) (Int) -> String = { n in
            var b = [UInt8](repeating: 0, count: min(64, max(8, n)))
            arc4random_buf(&b, b.count)
            return b64url(b)
        }
        let sha: @convention(block) (String) -> String = {
            Data(SHA256.hash(data: Data($0.utf8))).base64EncodedString()
        }
        let vergleich: @convention(block) (String, String) -> Bool = { gleich($0, $1) }
        wirt.setObject(sende, forKeyedSubscript: "sende" as NSString)
        wirt.setObject(trenne, forKeyedSubscript: "trenne" as NSString)
        wirt.setObject(schreibe, forKeyedSubscript: "log" as NSString)
        wirt.setObject(lade, forKeyedSubscript: "lade" as NSString)
        wirt.setObject(speichere, forKeyedSubscript: "speichere" as NSString)
        wirt.setObject(takt, forKeyedSubscript: "takt" as NSString)
        wirt.setObject(zeit, forKeyedSubscript: "zeit" as NSString)
        wirt.setObject(antwort, forKeyedSubscript: "antwort" as NSString)
        wirt.setObject(hash, forKeyedSubscript: "hash" as NSString)
        wirt.setObject(zufall, forKeyedSubscript: "zufall" as NSString)
        wirt.setObject(sha, forKeyedSubscript: "sha" as NSString)
        wirt.setObject(vergleich, forKeyedSubscript: "gleich" as NSString)
        js.setObject(wirt, forKeyedSubscript: "wirt" as NSString)

        for name in [
            "umgebung.js", "gemeinsam/kern.js", "gemeinsam/klang.js", "gemeinsam/buehne.js", "spiele/fn/werte.js",
            "spiele/fn/gelaende.js", "spiele/fn/leute.js", "spiele/fn/bewegung.js", "spiele/fn/beute.js",
            "spiele/fn/schuss.js", "spiele/fn/ki.js", "spiele/fn/boss.js", "spiele/fn/insel.js", "spiele/fn/runde.js",
            "spiele/fn/3d/hoehe.js", "mcwelt.js", "bf.js", "erfolge.js", "raeume.js", "konten.js",
        ] {
            let datei = o.programm.appendingPathComponent(name)
            guard let code = try? String(contentsOf: datei, encoding: .utf8) else {
                log("\(name) fehlt im Programmordner")
                exit(1)
            }
            js.evaluateScript(code, withSourceURL: datei)
            if fehler > 0 {
                log("Abbruch: \(name) ließ sich nicht laden")
                exit(1)
            }
        }
        dienst = js.evaluateScript("dienst")
        guard dienst.isObject else {
            log("raeume.js meldet keinen Dienst an")
            exit(1)
        }
    }

    func melde(_ text: String) {
        if sekunden() - stunde > 3600 {
            stunde = sekunden()
            zeilen = 0
        }
        zeilen += 1
        if zeilen <= Grenzen.zeilen { log(String(text.prefix(600))) }
    }

    @discardableResult
    func ruf(_ name: String, _ args: [Any] = []) -> JSValue? { dienst.invokeMethod(name, withArguments: args) }

    // MARK: Spielstände (nur einfache Namen, nur im Datenordner)

    func pfad(_ name: String) -> URL? {
        guard (1...40).contains(name.count),
            name.allSatisfy({ $0.isASCII && ($0.isLowercase || $0.isNumber || $0 == "-") })
        else { return nil }
        return o.daten.appendingPathComponent(name + ".json")
    }

    func grenze(_ name: String) -> Int { name.hasPrefix("konten") ? Grenzen.konten : Grenzen.datei }

    func lade(_ name: String) -> String? {
        guard let p = pfad(name), let d = try? Data(contentsOf: p), d.count <= grenze(name) else { return nil }
        return String(data: d, encoding: .utf8)
    }

    func speichere(_ name: String, _ text: String) -> Bool {
        guard let p = pfad(name), text.utf8.count <= grenze(name) else { return false }
        let neu = p.appendingPathExtension("neu")
        do {
            try Data(text.utf8).write(to: neu)
            chmod(neu.path, 0o600)  // nur dieser Benutzer darf lesen
            return rename(neu.path, p.path) == 0  // erst ganz schreiben, dann austauschen
        } catch {
            log("Speichern von \(name) ging nicht: \(error.localizedDescription)")
            return false
        }
    }

    // MARK: Passwörter auf eigener Reihe, Antworten auf Kontoanfragen

    func rechne(_ pw: String, _ salz: String, _ runden: Int, _ id: Int) -> Bool {
        guard rechnend < Grenzen.rechner + Grenzen.rechenStau,
            let s = Data(
                base64Encoded: salz.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
                    + String(repeating: "=", count: (4 - salz.count % 4) % 4)), s.count == 16
        else { return false }
        let n = min(2_000_000, max(100_000, runden)), salt = [UInt8](s)
        rechnend += 1
        rechner.addOperation { [weak self] in
            let h = pbkdf2(pw, salt, n).map { Data($0).base64EncodedString() }
            self?.reihe.async {
                guard let s = self else { return }
                s.rechnend -= 1
                s.ruf("kontoFertig", [id, h ?? NSNull()])
            }
        }
        return true
    }

    func kontoAntwort(_ nr: Int, _ code: Int, _ text: String) {
        guard let l = leitungen[nr], l.wartet, !l.zu else { return }
        l.wartet = false
        antworte(l, statusText[code] ?? "500 Internal Server Error", text, art: "application/json", fuer: l.fuer)
    }

    // MARK: Takt: läuft nur, solange jemand spielt

    func takt(_ ms: Int) {
        uhr?.cancel()
        uhr = nil
        if ms <= 0 {
            if let w = wach {
                ProcessInfo.processInfo.endActivity(w)
                wach = nil
            }
            return
        }
        if wach == nil {
            wach = ProcessInfo.processInfo.beginActivity(
                options: [.userInitiatedAllowingIdleSystemSleep, .latencyCritical], reason: "Online-Runde")
        }
        letzterTakt = sekunden()
        let u = DispatchSource.makeTimerSource(flags: .strict, queue: reihe)
        u.schedule(deadline: .now() + .milliseconds(ms), repeating: .milliseconds(ms), leeway: .milliseconds(1))
        u.setEventHandler { [weak self] in
            guard let s = self else { return }
            let jetzt = sekunden(), dt = jetzt - s.letzterTakt
            s.letzterTakt = jetzt
            s.ruf("tick", [min(dt, 0.25)])
        }
        u.resume()
        uhr = u
    }

    // MARK: Verbindungen annehmen

    func starte() {
        ladeRegeln()
        let tcp = NWProtocolTCP.Options()
        tcp.noDelay = true
        let p = NWParameters(tls: nil, tcp: tcp)
        p.requiredLocalEndpoint = .hostPort(host: "127.0.0.1", port: NWEndpoint.Port(rawValue: o.port)!)
        p.allowLocalEndpointReuse = true
        do { horcher = try NWListener(using: p) } catch {
            log("Port \(o.port) lässt sich nicht öffnen: \(error)")
            exit(1)
        }
        horcher!.stateUpdateHandler = { [weak self] z in
            if case .ready = z { log("Spielserver bereit auf 127.0.0.1:\(self?.o.port ?? 0)") }
            if case .failed(let e) = z {
                log("Server gestoppt: \(e)")
                exit(1)
            }
        }
        horcher!.newConnectionHandler = { [weak self] c in self?.neu(c) }
        horcher!.start(queue: reihe)

        let w = DispatchSource.makeTimerSource(queue: reihe)
        w.schedule(deadline: .now() + 5, repeating: 5, leeway: .seconds(1))
        w.setEventHandler { [weak self] in self?.putze() }
        w.resume()
        putzer = w
        waechter()
    }

    /// Fragt alle fünf Sekunden nach, ob die Reihe noch arbeitet. Bleibt die Antwort aus, beendet sich das Programm
    /// und macOS startet es neu.
    func waechter() {
        Thread.detachNewThread { [self] in
            while true {
                let da = DispatchSemaphore(value: 0)
                reihe.async { da.signal() }
                if da.wait(timeout: .now() + Grenzen.haengt) == .timedOut {
                    log("Server hängt, Neustart")
                    exit(2)
                }
                Thread.sleep(forTimeInterval: 5)
            }
        }
    }

    func neu(_ c: NWConnection) {
        guard leitungen.count < Grenzen.leitungen else {
            c.cancel()
            return
        }
        let l = Leitung(naechste, c)
        naechste += 1
        leitungen[l.nr] = l
        c.stateUpdateHandler = { [weak self, weak l] z in
            guard let s = self, let l = l else { return }
            switch z {
            case .failed, .cancelled: s.weg(l)
            default: break
            }
        }
        c.start(queue: reihe)
        hoere(l)
        reihe.asyncAfter(deadline: .now() + 8) { [weak self, weak l] in  // wer nur verbindet und nichts sagt, fliegt raus
            if let l = l, !l.spielt, !l.wartet { self?.weg(l) }
        }
    }

    func hoere(_ l: Leitung) {
        l.draht.receive(minimumIncompleteLength: 1, maximumLength: 16 * 1024) {
            [weak self, weak l] daten, _, fertig, f in
            guard let s = self, let l = l, !l.zu else { return }
            if let d = daten, !d.isEmpty {
                l.puffer.append(contentsOf: d)
                if l.spielt { s.rahmen(l) } else { s.anfrage(l) }
            }
            if fertig || f != nil { s.weg(l) } else if !l.zu { s.hoere(l) }
        }
    }

    func weg(_ l: Leitung) {
        guard !l.zu else { return }
        l.zu = true
        leitungen[l.nr] = nil
        l.draht.cancel()
        if l.spielt { ruf("raus", [l.nr]) }
    }

    func putze() {
        let jetzt = sekunden()
        for l in leitungen.values where l.spielt && jetzt - l.zuletzt > Grenzen.stille { trenne(l, 1001) }
        ruf("pflege")
    }

    // MARK: HTTP

    /// Körper in Stücken (Transfer-Encoding: chunked). nil: noch nicht ganz da. Leere Liste mit kaputt: unlesbar.
    func stuecke(_ b: ArraySlice<UInt8>) -> (inhalt: [UInt8]?, kaputt: Bool) {
        var i = b.startIndex, aus: [UInt8] = []
        while true {
            guard let z = b[i...].indices.dropLast().first(where: { b[$0] == 13 && b[$0 + 1] == 10 }) else {
                return (nil, b.count > Grenzen.koerper * 2)
            }
            let zeile = String(decoding: b[i..<z], as: UTF8.self).split(separator: ";").first.map(String.init) ?? ""
            guard let n = Int(zeile.trimmingCharacters(in: .whitespaces), radix: 16), n >= 0,
                aus.count + n <= Grenzen.koerper
            else { return ([], true) }
            i = z + 2
            if n == 0 {
                return b.endIndex - i >= 2 ? (b[i] == 13 && b[i + 1] == 10 ? (aus, false) : ([], true)) : (nil, false)
            }
            guard b.endIndex - i >= n + 2 else { return (nil, false) }
            aus += b[i..<(i + n)]
            guard b[i + n] == 13, b[i + n + 1] == 10 else { return ([], true) }
            i += n + 2
        }
    }

    func anfrage(_ l: Leitung) {
        guard !l.wartet else { return }
        guard
            let ende = l.puffer.indices.dropLast(3).first(where: {
                l.puffer[$0] == 13 && l.puffer[$0 + 1] == 10 && l.puffer[$0 + 2] == 13 && l.puffer[$0 + 3] == 10
            })
        else {
            if l.puffer.count > Grenzen.kopf { weg(l) }
            return
        }
        let text = String(decoding: l.puffer[..<ende], as: UTF8.self)
        var zeilen = text.components(separatedBy: "\r\n")
        let erste = zeilen.removeFirst().split(separator: " ")
        var kopf: [String: String] = [:]
        for z in zeilen {
            guard let i = z.firstIndex(of: ":") else { continue }
            kopf[z[..<i].lowercased()] = z[z.index(after: i)...].trimmingCharacters(in: .whitespaces)
        }
        guard erste.count == 3, ["GET", "POST", "OPTIONS"].contains(erste[0]) else {
            l.puffer.removeAll()
            antworte(l, "405 Method Not Allowed", "Nur GET und POST")
            return
        }
        let art = String(erste[0])
        let weg = erste[1].split(separator: "?", maxSplits: 1).first.map(String.init) ?? "/"
        let von = kopf["origin"] ?? "", erlaubt = o.herkunft.contains(von)
        l.anschluss = kopf["cf-connecting-ip"].map(anschluss) ?? "lokal"

        // POST und OPTIONS gibt es nur für /konto
        if art != "GET" && weg != "/konto" {
            l.puffer.removeAll()
            antworte(l, "405 Method Not Allowed", "Nur GET")
            return
        }
        // Körper einer POST-Anfrage: nur klein
        var koerper: [UInt8] = []
        if art == "POST" {
            let rest = l.puffer[(ende + 4)...]
            if kopf["transfer-encoding"]?.lowercased() == "chunked" {
                let (inhalt, kaputt) = stuecke(rest)
                if kaputt {
                    l.puffer.removeAll()
                    antworte(l, "400 Bad Request", "Unlesbar")
                    return
                }
                guard let i = inhalt else { return }  // auf den Rest warten
                koerper = i
            } else {
                guard let n = kopf["content-length"].flatMap({ Int($0) }), n >= 0 else {
                    l.puffer.removeAll()
                    antworte(l, "411 Length Required", "Länge fehlt")
                    return
                }
                guard n <= Grenzen.koerper else {
                    l.puffer.removeAll()
                    antworte(l, "413 Content Too Large", "Zu groß")
                    return
                }
                guard rest.count >= n else { return }  // auf den Rest warten
                koerper = Array(rest.prefix(n))
            }
        }
        l.puffer.removeAll()

        if weg == "/konto" {
            guard erlaubt else {
                antworte(l, "403 Forbidden", "Diese Seite darf den Server nicht benutzen")
                return
            }
            if art == "OPTIONS" {
                antworte(
                    l, "204 No Content", "", fuer: von,
                    extra:
                        "Access-Control-Allow-Methods: POST\r\nAccess-Control-Allow-Headers: Content-Type\r\nAccess-Control-Max-Age: 600\r\n"
                )
                return
            }
            guard art == "POST" else {
                antworte(l, "405 Method Not Allowed", "Nur POST", fuer: von)
                return
            }
            guard (kopf["content-type"] ?? "").lowercased().hasPrefix("text/plain") else {
                antworte(l, "415 Unsupported Media Type", "Nur text/plain", fuer: von)
                return
            }
            guard let body = String(bytes: koerper, encoding: .utf8) else {
                antworte(l, "400 Bad Request", "Unlesbar", fuer: von)
                return
            }
            l.wartet = true
            l.fuer = von
            reihe.asyncAfter(deadline: .now() + Grenzen.antwortZeit) { [weak self, weak l] in
                if let l = l, l.wartet {
                    self?.kontoAntwort(
                        l.nr, 503, "{\"f\":\"Der Server braucht gerade zu lange. Versuch es gleich nochmal.\"}")
                }
            }
            ruf("konto", [l.nr, body, l.anschluss])
            return
        }
        guard art == "GET" else {
            antworte(l, "405 Method Not Allowed", "Nur GET")
            return
        }

        if weg == "/spiel", kopf["upgrade"]?.lowercased() == "websocket" {
            guard erlaubt else {
                antworte(l, "403 Forbidden", "Diese Seite darf den Server nicht benutzen")
                return
            }
            guard let schluessel = kopf["sec-websocket-key"], schluessel.count == 24,
                kopf["sec-websocket-version"] == "13"
            else {
                antworte(l, "400 Bad Request", "Kein gültiger WebSocket")
                return
            }
            guard leitungen.values.filter({ $0.spielt && $0.anschluss == l.anschluss }).count < Grenzen.jeAnschluss
            else {
                antworte(l, "429 Too Many Requests", "Zu viele Verbindungen von diesem Anschluss")
                return
            }
            let summe = Data(Insecure.SHA1.hash(data: Data((schluessel + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").utf8)))
                .base64EncodedString()
            l.spielt = true
            l.zuletzt = sekunden()
            l.draht.send(
                content: Data(
                    "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: \(summe)\r\n\r\n"
                        .utf8), completion: .contentProcessed { _ in })
            ruf("rein", [l.nr, l.anschluss])
            if !l.puffer.isEmpty { rahmen(l) }
        } else if weg == "/status" {
            antworte(l, "200 OK", ruf("status")?.toString() ?? "{}", art: "application/json", fuer: erlaubt ? von : nil)
        } else if weg == "/rangliste" {
            antworte(
                l, "200 OK", ruf("rangliste")?.toString() ?? "{}", art: "application/json", fuer: erlaubt ? von : nil)
        } else if weg == "/" {
            antworte(
                l, "200 OK",
                "Hier läuft der Spielserver von „Was Justus zockt“. Gespielt wird auf https://justusswf-glitch.github.io/Meine-Seite/"
            )
        } else {
            antworte(l, "404 Not Found", "Gibt es hier nicht")
        }
    }

    func antworte(
        _ l: Leitung, _ status: String, _ text: String, art: String = "text/plain", fuer: String? = nil,
        extra: String = ""
    ) {
        var k =
            "HTTP/1.1 \(status)\r\nContent-Type: \(art); charset=utf-8\r\nContent-Length: \(text.utf8.count)\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer\r\nConnection: close\r\n"
            + extra
        if let f = fuer { k += "Access-Control-Allow-Origin: \(f)\r\nVary: Origin\r\n" }
        l.draht.send(
            content: Data((k + "\r\n" + text).utf8), contentContext: .finalMessage, isComplete: true,
            completion: .contentProcessed { [weak self, weak l] _ in
                self?.reihe.asyncAfter(deadline: .now() + 0.2) { if let l = l { self?.weg(l) } }
            })
    }

    // MARK: WebSocket-Rahmen

    func rahmen(_ l: Leitung) {
        var ab = 0
        defer { if ab > 0, !l.zu { l.puffer.removeFirst(min(ab, l.puffer.count)) } }
        while !l.zu {
            let da = l.puffer.count - ab
            guard da >= 2 else { return }
            let a = l.puffer[ab], b = l.puffer[ab + 1]
            guard a & 0x70 == 0, b & 0x80 != 0 else {
                trenne(l, 1002)
                return
            }
            var laenge = Int(b & 0x7f), vor = 2
            if laenge == 127 {
                trenne(l, 1009)
                return
            }
            if laenge == 126 {
                guard da >= 4 else { return }
                laenge = Int(l.puffer[ab + 2]) << 8 | Int(l.puffer[ab + 3])
                vor = 4
            }
            guard laenge <= Grenzen.nachricht else {
                trenne(l, 1009)
                return
            }
            guard da >= vor + 4 + laenge else { return }
            let m = ab + vor
            var inhalt = [UInt8](repeating: 0, count: laenge)
            for i in 0..<laenge { inhalt[i] = l.puffer[m + 4 + i] ^ l.puffer[m + (i & 3)] }
            ab = m + 4 + laenge
            stueck(l, fertig: a & 0x80 != 0, art: a & 0x0f, inhalt)
        }
    }

    func stueck(_ l: Leitung, fertig: Bool, art: UInt8, _ inhalt: [UInt8]) {
        let jetzt = sekunden()
        l.zuletzt = jetzt
        l.vorrat = min(Grenzen.vorrat, l.vorrat + (jetzt - l.gefuellt) * Grenzen.proSekunde) - 1
        l.gefuellt = jetzt
        guard l.vorrat > 0 else {
            trenne(l, 1008)
            return
        }
        switch art {
        case 8: trenne(l, 1000)
        case 9: if fertig, inhalt.count < 126 { schreibe(l, 0x8a, inhalt) }
        case 10: break
        case 1 where l.teil == nil, 0 where l.teil != nil:
            let alles = (l.teil ?? []) + inhalt
            guard alles.count <= Grenzen.nachricht else {
                trenne(l, 1009)
                return
            }
            if fertig {
                l.teil = nil
                ruf("text", [l.nr, String(decoding: alles, as: UTF8.self)])
            } else {
                l.teil = alles
            }
        default: trenne(l, 1003)
        }
    }

    func schreibe(_ l: Leitung, _ art: UInt8, _ inhalt: [UInt8], danach: (() -> Void)? = nil) {
        var r: [UInt8] = [art]
        let n = inhalt.count
        if n < 126 {
            r.append(UInt8(n))
        } else if n < 65536 {
            r += [126, UInt8(n >> 8), UInt8(n & 255)]
        } else {
            r.append(127)
            for i in (0..<8).reversed() { r.append(UInt8((n >> (i * 8)) & 255)) }
        }
        r += inhalt
        l.stau += r.count
        let menge = r.count
        l.draht.send(
            content: Data(r),
            completion: .contentProcessed { [weak l] _ in
                l?.stau -= menge
                danach?()
            })
    }

    func sende(_ nr: Int, _ text: String) {
        guard let l = leitungen[nr], l.spielt, !l.zu else { return }
        guard l.stau < Grenzen.stau else {
            weg(l)
            return
        }  // Leitung kommt nicht hinterher
        schreibe(l, 0x81, Array(text.utf8))
    }

    func trenne(_ l: Leitung, _ code: UInt16) {
        guard !l.zu else { return }
        l.zu = true
        leitungen[l.nr] = nil
        if l.spielt { ruf("raus", [l.nr]) }
        schreibe(l, 0x88, [UInt8(code >> 8), UInt8(code & 255)]) { [weak self] in
            self?.reihe.asyncAfter(deadline: .now() + 0.3) { l.draht.cancel() }
        }
    }
}

// MARK: - Start

var ausgabe = stat()
if fstat(STDOUT_FILENO, &ausgabe) == 0, ausgabe.st_mode & S_IFMT == S_IFREG, ausgabe.st_size > Grenzen.protokoll {
    ftruncate(STDOUT_FILENO, 0)
}

let server = Server(Optionen(CommandLine.arguments))
try? FileManager.default.createDirectory(
    at: server.o.daten, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
signal(SIGPIPE, SIG_IGN)
var signale: [DispatchSourceSignal] = []
for s in [SIGTERM, SIGINT] {
    signal(s, SIG_IGN)
    let q = DispatchSource.makeSignalSource(signal: s, queue: server.reihe)
    q.setEventHandler {  // vor dem Ausschalten die Welten sichern
        server.ruf("ende")
        log("Spielserver beendet")
        exit(0)
    }
    q.resume()
    signale.append(q)
}
server.reihe.async { server.starte() }
dispatchMain()
