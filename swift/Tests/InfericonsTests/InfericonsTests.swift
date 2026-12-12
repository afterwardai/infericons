import SwiftUI
import XCTest

@testable import Infericons
@testable import InfericonsDirectory

#if canImport(AppKit)
  import AppKit
#endif

final class InfericonsTests: XCTestCase {
  #if canImport(AppKit)
    /// Needs a compiled asset catalog, so run it with xcodebuild, not `swift test`.
    func testEveryVariantAndGlyphLoads() throws {
      let bundle = Infericons.resourceBundle
      var missing: [String] = []
      for brand in InferenceBrand.allCases {
        XCTAssertFalse(brand.variants.isEmpty, brand.rawValue)
        for variant in brand.variants where bundle.image(forResource: brand.assetName(variant)) == nil {
          missing.append(brand.assetName(variant))
        }
      }
      for glyph in InferenceGlyph.allCases where bundle.image(forResource: "glyph-\(glyph.rawValue)") == nil {
        missing.append(glyph.rawValue)
      }
      XCTAssertEqual(missing, [])
    }
  #endif

  func testModelNamesResolve() {
    let catalog = InferenceCatalog.shared
    XCTAssertEqual(catalog.brand(forModel: "claude-sonnet-5-5"), .claude)
    XCTAssertEqual(catalog.brand(forModel: "meta-llama/llama-9"), .llama)
    XCTAssertNil(catalog.brand(forModel: "no-such-thing"))
  }

  func testEveryDirectoryLogoExists() {
    let missing = InferenceCatalog.shared.organizations.filter {
      $0.logo != nil && DirectoryLogo.url(for: $0.id) == nil
    }
    XCTAssertEqual(missing.map(\.id), [])
  }
}
