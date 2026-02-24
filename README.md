# LARVAE: Autonomous Geometric Swarm Assembly

A browser-based 2D simulation demonstrating emergent swarm behavior. Completely stateless autonomous agents (LARVAE) attempt to solve a spatial packing problem (assembling stained-glass-like pieces into an arbitrary boundary) using strictly local geometric logic.

## 🚀 The Concept
Unlike traditional physics engines that calculate masses, forces, and global collisions, this simulation relies entirely on local **Polygon Boolean Operations** (via `ClipperLib`).

There is no "Global Orchestrator" telling the agents where pieces belong. Each LARVA is 100% blind to the global picture and operates on primitive, localized instincts:
1. **Find & Grab:** Pick up the nearest, smallest available glass piece.
2. **Scan Edges:** Physically drag the piece to a boundary (the BOWL or another stabilized piece).
3. **Geometric Snapping:** Rotate the piece to test every straight edge against the environmental walls.
4. **Evaluate:** If the piece fits flush into a corner without bleeding out of bounds, stabilize it.
5. **Abandon:** If an agent tries and fails to park a piece multiple times, it drops it. If the swarm collectively drops a piece 4 times, it is permanently marked as "scrap" (grayed out) and ignored.

The result is a highly organic, self-organizing mosaic build process.

## ⚙️ Features
- **Procedural Vitrail Generation**: Glass pieces are generated dynamically by recursively slicing polygons along their longest axis.
- **Dynamic BOWL Boundaries**: Switch between 5 different container shapes (Quarter Circle, Full Circle, Square, Triangle, Hexagon) on the fly.
- **Deterministic Edge-Matching**: Agents don't just wiggle pieces; they mathematically extract boundaries and pre-calculate perfect parallel snaps.
- **No Physics Engine**: 0 collisions, 0 velocity forces. Strict `Shape A - Shape B` area intersections.

## 🛠️ Stack
- `HTML5` + `CSS3`
- `JavaScript (Vanilla)`
- `p5.js` (Rendering Canvas)
- `ClipperLib` (Complex Polygon Boolean Operations)

## 🏃 How to run
This is a purely static site.
1. Clone the repository.
2. Open [index.html](cci:7://file:///c:/Users/Gru%20Junior/.gemini/antigravity/playground/exo-nova/index.html:0:0-0:0) in any modern web browser.
3. Configure your swarm size and BOWL shape.
4. Click **Start Simulation**.
