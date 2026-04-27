# Hirschberg's Algorithm — Edit Distance Visualizer

An interactive, step-by-step visualization of **Hirschberg's edit distance algorithm**.

## Website
[Launch the visualization](https://mhdgohel.github.io/Hirschberg-algo-visualization/)

## Features
- **Input** two DNA strings
- **Edit distance** computed via Hirschberg's divide-and-conquer algorithm
- **Optimal alignment** displayed with color-coded Match / Substitution / Gap tiles
- **Step-by-step execution cards** — every recursive call shown with:
  - Forward NW score row
  - Backward NW score row
  - Combined cost row + optimal split point highlighted

## Algorithm Overview
Hirschberg (1975) achieves **O(m+n) space** while still producing the full alignment by:
1. Splitting string A at its midpoint
2. Running NW forward on the top half → score row
3. Running NW backward on the bottom half (reversed) → score row
4. Adding the two rows to find the optimal column to split string B
5. Recursing on both halves until a base case is reached

Space: **O(m+n)**  Time: **O(mn)**

## Reference
Hirschberg, D.S. (1975). *A linear space algorithm for computing maximal common subsequences.* Communications of the ACM, 18(6), 341–343.
