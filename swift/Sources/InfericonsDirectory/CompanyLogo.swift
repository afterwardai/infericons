import Infericons
import SwiftUI

/// The vector mark of a company when there is one, else its raster logo.
public struct CompanyLogo: View {
  private let slug: String
  private let size: CGFloat

  public init(_ slug: String, size: CGFloat = 24) {
    self.slug = slug
    self.size = size
  }

  public var body: some View {
    let company = InferenceCatalog.shared.organizations.first { $0.id == slug }
    Group {
      if let brand = company?.brand.flatMap(InferenceBrand.init(rawValue:)) {
        brand.image().resizable()
      } else if let logo = DirectoryLogo.image(for: slug) {
        logo.resizable()
      } else {
        InferenceGlyph.provider.image.resizable()
      }
    }
    .scaledToFit()
    .frame(width: size, height: size)
    .accessibilityLabel(company?.name ?? slug)
  }
}
