import Foundation

public enum InferenceCategory: String, CaseIterable, Identifiable, Sendable {
  case lab, gateway, neocloud, hyperscaler, sandbox
  case inferenceProvider = "inference-provider"
  case gpuProvider = "gpu-provider"
  case gpuCompany = "gpu-company"

  public var id: String { rawValue }
  public var title: String { InferenceCatalog.shared.categories[rawValue] ?? rawValue }
}

public struct InferenceCatalog: Decodable, Sendable {
  public struct Brand: Decodable, Sendable {
    public let name: String
    public let variants: [String: String]
  }
  public struct Creator: Decodable, Sendable {
    public let name: String
    public let brand: String?
  }
  public struct Organization: Decodable, Identifiable, Sendable {
    public let id: String
    public let name: String
    public let categories: [String]
    public let kinds: [String]
    public let website: String?
    public let brand: String?
    public let logo: String?
  }
  public struct Project: Decodable, Identifiable, Sendable {
    public let id: String
    public let name: String
    public let organization: String
    public let github: String?
    public let brand: String?
  }
  public struct GPU: Decodable, Identifiable, Sendable {
    public let id: String
    public let name: String
    public let vendor: String
    public let brand: String?
  }
  public struct Model: Decodable, Identifiable, Sendable {
    public let id: String
    public let modality: String
    public let brand: String?
  }

  public struct ModelFamily: Decodable, Identifiable, Sendable {
    public let id: String
    public let name: String
    public let modality: String
    public let maker: String?
    public let brand: String?
  }

  public let categories: [String: String]
  public let modelFamilies: [ModelFamily]
  public let brands: [String: Brand]
  public let creators: [String: Creator]
  public let families: [String: String?]
  public let organizations: [Organization]
  public let projects: [Project]
  public let gpus: [GPU]
  public let models: [Model]

  public static let shared: InferenceCatalog = {
    guard let url = Bundle.module.url(forResource: "catalog", withExtension: "json"),
      let data = try? Data(contentsOf: url),
      let catalog = try? JSONDecoder().decode(InferenceCatalog.self, from: data)
    else { fatalError("Infericons: catalog.json is missing or damaged") }
    return catalog
  }()

  public func organizations(in category: InferenceCategory) -> [Organization] {
    organizations.filter { $0.categories.contains(category.rawValue) }
  }

  /// The brand for a model name such as `claude-sonnet-5-5` or `meta-llama/llama-4`.
  public func brand(forModel model: String) -> InferenceBrand? {
    let full = model.trimmingCharacters(in: .whitespaces).lowercased()
    if let known = models.first(where: { $0.id.lowercased() == full })?.brand {
      return InferenceBrand(rawValue: known)
    }
    let parts = full.split(separator: "/", maxSplits: 1).map(String.init)
    let family = String((parts.last ?? "").prefix { $0.isASCII && $0.isLetter })
    let id = families[family] ?? (parts.count > 1 ? creators[parts[0]]?.brand : nil)
    return id.flatMap(InferenceBrand.init(rawValue:))
  }
}
