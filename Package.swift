// swift-tools-version: 5.9
import PackageDescription

let package = Package(
  name: "Infericons",
  platforms: [.iOS(.v16), .macOS(.v13), .visionOS(.v1)],
  products: [
    .library(name: "Infericons", targets: ["Infericons"]),
    // The raster logos of the directory are large, so they are a separate product.
    .library(name: "InfericonsDirectory", targets: ["InfericonsDirectory"]),
  ],
  targets: [
    .target(name: "Infericons", path: "swift/Sources/Infericons", resources: [.process("Resources")]),
    .target(
      name: "InfericonsDirectory", dependencies: ["Infericons"], path: "swift/Sources/InfericonsDirectory",
      resources: [.copy("Resources")]),
    .testTarget(
      name: "InfericonsTests", dependencies: ["Infericons", "InfericonsDirectory"],
      path: "swift/Tests/InfericonsTests"),
  ]
)
