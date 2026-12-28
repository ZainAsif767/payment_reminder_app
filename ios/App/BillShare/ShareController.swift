import UIKit
import Vision
import UniformTypeIdentifiers

final class ShareController: UIViewController {
    let label = UILabel()
    let done = UIButton(type: .system)

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .systemBackground
        label.numberOfLines = 0
        label.textAlignment = .center
        label.font = .preferredFont(forTextStyle: .headline)
        label.text = "Duewise is reading this image on device…"
        done.setTitle("Done", for: .normal)
        done.addTarget(self, action: #selector(finish), for: .touchUpInside)
        done.isHidden = true
        let stack = UIStackView(arrangedSubviews: [label, done])
        stack.axis = .vertical
        stack.spacing = 24
        stack.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(stack)
        NSLayoutConstraint.activate([
            stack.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            stack.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 30),
            stack.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -30)
        ])
        guard let input = extensionContext?.inputItems.first as? NSExtensionItem,
              let provider = input.attachments?.first else { show(false); return }
        provider.loadFileRepresentation(forTypeIdentifier: UTType.image.identifier) { url, _ in
            guard let url else { self.show(false); return }
            do {
                let request = VNRecognizeTextRequest()
                request.recognitionLanguages = ["en-US"]
                try VNImageRequestHandler(url: url).perform([request])
                let lines = request.results?.compactMap { $0.topCandidates(1).first?.string } ?? []
                guard !lines.isEmpty, let group = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: "group.com.zainasif.duewise") else {
                    self.show(false); return
                }
                let folder = group.appendingPathComponent("Library/Caches")
                try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
                let text = lines.joined(separator: "\n").prefix(12000)
                try Data(text.utf8).write(to: folder.appendingPathComponent("bill.txt"), options: [.atomic, .completeFileProtection])
                self.show(true)
            } catch { self.show(false) }
        }
    }

    func show(_ ok: Bool) {
        DispatchQueue.main.async {
            self.label.text = ok ? "Open Duewise within five minutes to review the extracted text." : "Couldn’t read this bill. Try the image picker in Duewise."
            self.done.isHidden = false
        }
    }

    @objc func finish() {
        extensionContext?.completeRequest(returningItems: nil)
    }
}
