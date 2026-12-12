import Foundation
import SwiftUI

public enum DirectoryLogo {
  /// The logo file of an organization in the Data Hub directory, by its slug.
  public static func url(for slug: String) -> URL? {
    ["png", "jpg"].lazy
      .compactMap { Bundle.module.url(forResource: slug, withExtension: $0, subdirectory: "Resources") }
      .first
  }

  public static func image(for slug: String) -> Image? {
    guard let path = url(for: slug)?.path else { return nil }
    #if canImport(UIKit)
      return UIImage(contentsOfFile: path).map(Image.init(uiImage:))
    #else
      return NSImage(contentsOfFile: path).map(Image.init(nsImage:))
    #endif
  }
}
