import Foundation
import SwiftUI

public enum IconVariant: String, CaseIterable, Sendable {
  case mono, color, text, brand, white, full
  case fullWhite = "full-white"
  case textCn = "text-cn"
  case textColor = "text-color"
  case brandColor = "brand-color"
}

extension InferenceBrand {
  /// The variants that this brand has artwork for.
  public var variants: [IconVariant] {
    IconVariant.allCases.filter { InferenceCatalog.shared.brands[rawValue]?.variants[$0.rawValue] != nil }
  }

  public var name: String { InferenceCatalog.shared.brands[rawValue]?.name ?? rawValue }

  /// The asset name of the asked variant, else color, else mono.
  public func assetName(_ variant: IconVariant = .color) -> String {
    let have = variants
    let pick = [variant, .color, .mono].first(where: have.contains) ?? have.first ?? .mono
    return "\(rawValue)-\(pick.rawValue)"
  }

  /// One-ink artwork is a template image, so `foregroundStyle` colors it.
  public func image(_ variant: IconVariant = .color) -> Image {
    Image(assetName(variant), bundle: .module)
  }
}

extension InferenceGlyph {
  public var image: Image { Image("glyph-\(rawValue)", bundle: .module) }
}

/// A brand icon that keeps its shape inside a given height.
public struct BrandIcon: View {
  private let brand: InferenceBrand
  private let variant: IconVariant
  private let size: CGFloat

  public init(_ brand: InferenceBrand, variant: IconVariant = .color, size: CGFloat = 24) {
    self.brand = brand
    self.variant = variant
    self.size = size
  }

  public var body: some View {
    brand.image(variant)
      .resizable()
      .scaledToFit()
      .frame(height: size)
      .accessibilityLabel(brand.name)
  }
}

/// The bundle that holds the artwork, for code that needs `UIImage` or `NSImage`.
public enum Infericons {
  public static var resourceBundle: Bundle { .module }
}
