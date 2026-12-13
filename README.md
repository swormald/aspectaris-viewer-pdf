# Aspectaris PDF viewer

Renders one publication record in the main viewer. The host supplies the paper and a map of organization records by UUID. The embedded PDF preview starts when a reader requests it, and the source PDF link remains available.

Import `renderPublication` from `src/viewer.js` and include `src/style.css`. The viewer accepts the `aspectaris.ot-papers.v1` publication format.

[Standalone viewer demo](https://swormald.github.io/aspectaris-viewer-pdf/)
