// geom.js
// Utility wrapper for ClipperLib and some 2D geometry math

const GEOM = {
    // Clipper uses integer coordinates. We need to scale our float coordinates up.
    SCALE: 1000,

    // Convert an array of p5.Vector or {x, y} to Clipper format
    toClipperPath: function (poly) {
        return poly.map(p => {
            return { X: Math.round(p.x * this.SCALE), Y: Math.round(p.y * this.SCALE) };
        });
    },

    // Convert from Clipper format back to {x, y}
    fromClipperPath: function (clipPath) {
        return clipPath.map(p => {
            return { x: p.X / this.SCALE, y: p.Y / this.SCALE };
        });
    },

    // Calculate total area of a polygon (array of {x, y}) using Shoelace formula
    calculateArea: function (poly) {
        let area = 0;
        let j = poly.length - 1;
        for (let i = 0; i < poly.length; i++) {
            area += (poly[j].x + poly[i].x) * (poly[j].y - poly[i].y);
            j = i;
        }
        return Math.abs(area / 2);
    },

    calculateCentroid: function (poly) {
        let cx = 0, cy = 0, area = 0;
        let j = poly.length - 1;
        for (let i = 0; i < poly.length; i++) {
            const v1 = poly[j];
            const v2 = poly[i];
            const f = v1.x * v2.y - v2.x * v1.y;
            cx += (v1.x + v2.x) * f;
            cy += (v1.y + v2.y) * f;
            area += f;
            j = i;
        }
        area *= 3;
        if (area === 0) return { x: poly[0].x, y: poly[0].y };
        return { x: cx / area, y: cy / area };
    },

    // Boolean operations: intersection, union, difference
    // poly1 and poly2 are arrays of {x, y}. Returns array of arrays of {x, y} (multiple polygons possible)
    clipPolygons: function (subjectPoly, clipPoly, clipType) {
        const subjPath = this.toClipperPath(subjectPoly);
        const clipPath = this.toClipperPath(clipPoly);

        const cpr = new ClipperLib.Clipper();
        cpr.AddPath(subjPath, ClipperLib.PolyType.ptSubject, true);
        cpr.AddPath(clipPath, ClipperLib.PolyType.ptClip, true);

        const solution = new ClipperLib.Paths();
        cpr.Execute(clipType, solution, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);

        return solution.map(path => this.fromClipperPath(path));
    },

    intersectionArea: function (poly1, poly2) {
        const intersectPolys = this.clipPolygons(poly1, poly2, ClipperLib.ClipType.ctIntersection);
        let area = 0;
        for (const p of intersectPolys) {
            area += this.calculateArea(p);
        }
        return area;
    },

    // Offsets a polygon by delta (positive expands, negative shrinks). 
    // JoinType is typically jtMiter
    offsetPolygon: function (poly, delta) {
        const path = this.toClipperPath(poly);
        const co = new ClipperLib.ClipperOffset();
        const solution = new ClipperLib.Paths();
        co.AddPath(path, ClipperLib.JoinType.jtMiter, ClipperLib.EndType.etClosedPolygon);
        co.Execute(solution, delta * this.SCALE);
        return solution.map(p => this.fromClipperPath(p));
    },

    // Check if a point is inside a polygon
    pointInPolygon: function (point, poly) {
        const pt = { X: Math.round(point.x * this.SCALE), Y: Math.round(point.y * this.SCALE) };
        const path = this.toClipperPath(poly);
        return ClipperLib.Clipper.PointInPolygon(pt, path) !== 0; // 0 is outside
    }
};
