// models.js

class Bowl {
    constructor(radius, cx, cy, shapeType = 'quarter-circle') {
        this.radius = radius;
        this.cx = cx;
        this.cy = cy;
        this.shapeType = shapeType;
        this.borderThick = 5;
        this.boundary = this.generateBoundary();
        this.area = GEOM.calculateArea(this.boundary);
    }

    generateBoundary() {
        const points = [];
        if (this.shapeType === 'quarter-circle') {
            // Lower-right quarter circle relative to a top-left center
            const rx = this.radius;
            const center = { x: this.cx - rx / 2, y: this.cy - rx / 2 };
            points.push({ x: center.x, y: center.y });
            points.push({ x: center.x + rx, y: center.y });
            const segments = 60;
            for (let i = 1; i <= segments; i++) {
                const angle = (Math.PI / 2) * (i / segments);
                points.push({
                    x: center.x + rx * Math.cos(angle),
                    y: center.y + rx * Math.sin(angle)
                });
            }
        } else if (this.shapeType === 'circle') {
            const r = this.radius / 1.5; // Slightly smaller to fit bounds comfortably
            const segments = 100;
            for (let i = 0; i < segments; i++) {
                const angle = (Math.PI * 2) * (i / segments);
                points.push({
                    x: this.cx + r * Math.cos(angle),
                    y: this.cy + r * Math.sin(angle)
                });
            }
        } else if (this.shapeType === 'square') {
            const halfR = this.radius / 1.5;
            points.push({ x: this.cx - halfR, y: this.cy - halfR });
            points.push({ x: this.cx + halfR, y: this.cy - halfR });
            points.push({ x: this.cx + halfR, y: this.cy + halfR });
            points.push({ x: this.cx - halfR, y: this.cy + halfR });
        } else if (this.shapeType === 'triangle') {
            const r = this.radius / 1.2;
            for (let i = 0; i < 3; i++) {
                const angle = (Math.PI * 2 * i) / 3 - Math.PI / 2;
                points.push({
                    x: this.cx + r * Math.cos(angle),
                    y: this.cy + r * Math.sin(angle)
                });
            }
        } else if (this.shapeType === 'hexagon') {
            const r = this.radius / 1.5;
            for (let i = 0; i < 6; i++) {
                const angle = (Math.PI * 2 * i) / 6;
                points.push({
                    x: this.cx + r * Math.cos(angle),
                    y: this.cy + r * Math.sin(angle)
                });
            }
        }
        return points;
    }

    draw(p) {
        p.stroke(0); // Black border
        p.strokeWeight(this.borderThick);
        p.fill(255); // White fill

        p.beginShape();
        for (const pt of this.boundary) {
            p.vertex(pt.x, pt.y);
        }
        p.endShape(p.CLOSE);
    }

    // Returns true if the given polygon is completely inside the Bowl
    isFullyInside(poly) {
        // 1. Strict vertex check: no vertex can be outside the boundary
        for (const p of poly) {
            if (!GEOM.pointInPolygon(p, this.boundary)) {
                return false;
            }
        }

        // 2. Volume check: ensure the edges don't cut across the boundary 
        // by verifying the intersection area is virtually identical to the polygon's area.
        const area = GEOM.calculateArea(poly);
        const interArea = GEOM.intersectionArea(poly, this.boundary);
        return (area - interArea) < 1.0;
    }
}

class Glass {
    constructor(vertices, color) {
        this.baseVertices = this.centerVertices(vertices); // Stores vertices centered around 0,0
        this.calcCenterAndArea(vertices); // sets this.cx, this.cy, this.area
        this.rotation = 0; // in radians
        this.color = color || [100, 150, 200]; // Default blue-ish
        this.isHeld = false;
        this.isStabilized = false;
        this.abandoned = false;
        this.failCount = 0;
    }

    // Center vertices so rotation is around geometric center
    centerVertices(verts) {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const v of verts) {
            minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
            minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y);
        }
        const cx = (minX + maxX) / 2;
        const cy = (minY + maxY) / 2;

        return verts.map(v => ({ x: v.x - cx, y: v.y - cy }));
    }

    calcCenterAndArea(verts) {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const v of verts) {
            minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
            minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y);
        }
        this.cx = (minX + maxX) / 2;
        this.cy = (minY + maxY) / 2;
        this.area = GEOM.calculateArea(verts);
    }

    // Get current world vertices based on position and rotation
    getVertices() {
        const cosR = Math.cos(this.rotation);
        const sinR = Math.sin(this.rotation);

        return this.baseVertices.map(v => {
            const rx = v.x * cosR - v.y * sinR;
            const ry = v.x * sinR + v.y * cosR;
            return {
                x: this.cx + rx,
                y: this.cy + ry
            };
        });
    }

    draw(p) {
        const verts = this.getVertices();

        p.strokeWeight(1);
        if (this.abandoned) {
            p.stroke(200);
            p.fill(this.color[0], this.color[1], this.color[2], 15);
        } else {
            if (this.isHeld) {
                p.stroke(255, 0, 0); // Brighter red outline when held
                p.strokeWeight(2);
            } else if (this.isStabilized) {
                p.stroke(0, 255, 0); // Green outline if stabilized
            } else {
                p.stroke(100);
            }
            // 80% transparency -> 51 alpha (0-255 scale, 255 * 0.2)
            p.fill(this.color[0], this.color[1], this.color[2], 51);
        }

        p.beginShape();
        for (const v of verts) {
            p.vertex(v.x, v.y);
        }
        p.endShape(p.CLOSE);

        // Draw cross if held
        if (this.isHeld) {
            p.stroke(255, 0, 0);
            p.strokeWeight(2);
            const crossSize = 5;
            p.line(this.cx - crossSize, this.cy, this.cx + crossSize, this.cy);
            p.line(this.cx, this.cy - crossSize, this.cx, this.cy + crossSize);
        }
    }
}

class Larva {
    constructor(x, y, bowlRadius) {
        this.x = x;
        this.y = y;
        this.heldGlass = null;

        // Speeds:
        // Translation: 1 radius / 3s. Assume 60fps -> 180 frames. Speed per frame = radius / 180
        this.transSpeed = bowlRadius / (3 * 60);
        // Rotation: 360 deg / 4s -> Math.PI*2 / 240 frames
        this.rotSpeed = (Math.PI * 2) / (4 * 60);

        // Stagger initial actions to prevent a massive CPU lag spike on frame 1
        this.actionTimer = random(0, 60);
        this.currentAction = 'find';
        this.targetGlass = null;
        this.failStreak = 0;
        this.lastDroppedGlass = null;
        this.ignoreTimer = 0;
    }

    update() {
        if (this.currentAction === 'parked') return; // Larva is resting under its stabilized glass

        if (!this.heldGlass) {
            this.handleUnloaded();
        } else {
            this.handleLoaded();
        }
    }

    handleUnloaded() {
        if (this.ignoreTimer > 0) this.ignoreTimer--;

        if (!this.targetGlass) {
            let bestPiece = null;
            let bestScore = -Infinity;
            for (const g of glasses) {
                // Ignore stabilized, held, abandoned AND the recently dropped piece (if timer active)
                if (!g.isHeld && !g.isStabilized && !g.abandoned) {
                    if (this.ignoreTimer > 0 && g === this.lastDroppedGlass) {
                        continue; // Skip this one for a while
                    }

                    const dist = distSq(this.x, this.y, g.cx, g.cy);
                    // Heuristic: Distance is bad, being too large is also slightly bad.
                    // We want them to pick up nearby manageable pieces first to fill gaps.
                    const score = -dist - (g.area * 0.5);
                    if (score > bestScore) {
                        bestScore = score;
                        bestPiece = g;
                    }
                }
            }

            if (bestPiece) {
                this.targetGlass = bestPiece;
            } else {
                // No pieces left? Wander
                this.x += random(-1, 1);
                this.y += random(-1, 1);
            }
        } else {
            // Crawl towards target glass
            const dx = this.targetGlass.cx - this.x;
            const dy = this.targetGlass.cy - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < 5) { // Reached
                if (!this.targetGlass.isHeld && !this.targetGlass.isStabilized) {
                    this.heldGlass = this.targetGlass;
                    this.heldGlass.isHeld = true;
                    this.targetGlass = null;
                    this.currentAction = 'decide';
                    this.actionTimer = 0;
                } else {
                    // Someone else got it
                    this.targetGlass = null;
                }
            } else {
                // Move towards
                this.x += (dx / dist) * this.transSpeed;
                this.y += (dy / dist) * this.transSpeed;
            }
        }
    }

    handleLoaded() {
        if (this.actionTimer <= 0) {
            // If failing too much, force a tryMatch to do a 360 sweep, or drop
            if (this.failStreak > 5) {
                this.currentAction = 'drop';
                this.actionTimer = 1;
            } else if (this.failStreak > 2) {
                this.currentAction = 'tryMatch';
                this.actionTimer = 15;
            } else {
                const rand = random(100);
                if (rand < 30) {
                    this.currentAction = 'crawl';
                    this.actionTimer = random(30, 90);
                    this.crawlDir = random(PI * 2);
                } else if (rand < 60) {
                    this.currentAction = 'turn';
                    this.actionTimer = random(30, 90);
                    // Turn steadily
                    this.turnDir = random() > 0.5 ? 1 : -1;
                } else {
                    this.currentAction = 'tryMatch';
                    this.actionTimer = 15;
                }
            }
        }

        this.actionTimer--;

        // Apply action
        if (this.currentAction === 'crawl') {
            const nx = this.x + Math.cos(this.crawlDir) * this.transSpeed;
            const ny = this.y + Math.sin(this.crawlDir) * this.transSpeed;

            // Check if holding glass and moving it out of bounds
            const testGlass = new Glass(this.heldGlass.baseVertices, this.heldGlass.color);
            testGlass.cx = nx; testGlass.cy = ny;
            testGlass.rotation = this.heldGlass.rotation;

            if (bowl.isFullyInside(testGlass.getVertices())) {
                this.x = nx;
                this.y = ny;
                this.heldGlass.cx = nx;
                this.heldGlass.cy = ny;
            } else {
                this.actionTimer = 0; // stop crawling
            }
        } else if (this.currentAction === 'turn') {
            const nr = this.heldGlass.rotation + this.turnDir * this.rotSpeed;

            const testGlass = new Glass(this.heldGlass.baseVertices, this.heldGlass.color);
            testGlass.cx = this.x; testGlass.cy = this.y;
            testGlass.rotation = nr;

            if (bowl.isFullyInside(testGlass.getVertices())) {
                this.heldGlass.rotation = nr;
            } else {
                this.actionTimer = 0;
            }
        } else if (this.currentAction === 'tryMatch') {
            const matched = this.tryMatchGeometry();
            if (matched) {
                this.heldGlass.isStabilized = true;
                this.heldGlass.isHeld = false;

                // Larva rests under its parked glass
                this.x = this.heldGlass.cx;
                this.y = this.heldGlass.cy;

                this.heldGlass = null;
                this.failStreak = 0;
                this.currentAction = 'parked'; // State to never move again
            } else {
                this.failStreak++;
            }
        } else if (this.currentAction === 'drop') {
            this.lastDroppedGlass = this.heldGlass;
            this.ignoreTimer = 120; // Ignore this specific piece for 2 seconds (120 frames)

            this.heldGlass.failCount++;
            if (this.heldGlass.failCount >= 4) { // Abandon permanently after 4 drops
                this.heldGlass.abandoned = true;
            }

            this.heldGlass.isHeld = false;
            this.heldGlass = null;
            this.failStreak = 0;
            this.currentAction = 'find';

            // Immediately walk away from dropped piece
            this.x += random(-20, 20);
            this.y += random(-20, 20);
        }
    }

    evaluatePose(testGlass) {
        const testVerts = testGlass.getVertices();

        // STRICT REQUIREMENT: Cannot bleed outside bowl
        if (!bowl.isFullyInside(testVerts)) {
            return { score: -Infinity, overlap: 99999, contact: 0 };
        }

        let totalOverlap = 0;
        let totalContact = 0;

        const maxDim = bowl.radius * 0.4; // Filter out far away glasses
        // Calculate overlap and contact with stabilized
        for (const g of glasses) {
            if (g.isStabilized && g !== this.heldGlass) {
                // Fast bounding box check
                if (Math.abs(g.cx - testGlass.cx) > maxDim || Math.abs(g.cy - testGlass.cy) > maxDim) continue;

                const gVerts = g.getVertices();
                const overlap = GEOM.intersectionArea(testVerts, gVerts);
                totalOverlap += overlap;

                // For contact, we use the expanded area intersection. Increased from 2 to 3.
                const expanded = GEOM.offsetPolygon(testVerts, 3);
                if (expanded && expanded[0]) {
                    const expandedInter = GEOM.intersectionArea(expanded[0], gVerts);
                    totalContact += (expandedInter - overlap);
                }
            }
        }

        // Calculate overlap and contact with boundary
        const boundsInter = GEOM.intersectionArea(testVerts, bowl.boundary);
        const testArea = GEOM.calculateArea(testVerts);
        let outsideArea = testArea - boundsInter; // Area of piece outside the bowl

        // Float precision fix: 1.0 area is ~1px. Ignore it.
        if (outsideArea < 1.0) outsideArea = 0;

        totalOverlap += outsideArea;

        const expanded2 = GEOM.offsetPolygon(testVerts, 3);
        if (expanded2 && expanded2[0]) {
            const expBoundsInter = GEOM.intersectionArea(expanded2[0], bowl.boundary);
            const expOutsideArea = GEOM.calculateArea(expanded2[0]) - expBoundsInter;

            totalContact += (expOutsideArea - outsideArea);
        }

        // Calculate "corner pull" or "flushness"
        // We want the vertices of the dragged glass to be as close to the BOWL boundary as possible
        let boundaryPullScore = 0;
        for (const v of testVerts) {
            let minDistSq = Infinity;
            for (const bp of bowl.boundary) {
                const dsq = distSq(v.x, v.y, bp.x, bp.y);
                if (dsq < minDistSq) minDistSq = dsq;
            }
            // Reward vertices that are extremely close to the edge (minDistSq approaches 0)
            boundaryPullScore += Math.max(0, 100 - minDistSq) * 0.05;
        }

        // If no overlap and no contact, give a gentle push OUTWARDS (towards the edge)
        if (totalContact === 0 && totalOverlap === 0) {
            const maxDistSq = bowl.radius * bowl.radius;
            const distSq = (testGlass.cx - bowl.cx) ** 2 + (testGlass.cy - bowl.cy) ** 2;
            const proximityScore = (distSq / maxDistSq) * 0.9; // Scale strictly < 1.0 (real contact)
            return {
                score: proximityScore,
                overlap: 0,
                contact: 0
            };
        }

        // Normal contact evaluation
        return {
            score: totalContact + boundaryPullScore - (totalOverlap * 10),
            overlap: totalOverlap,
            contact: totalContact
        };
    }

    tryMatchGeometry() {
        const initialPose = { x: this.heldGlass.cx, y: this.heldGlass.cy, r: this.heldGlass.rotation };
        const heldVertsBase = this.heldGlass.baseVertices;
        const heldArea = GEOM.calculateArea(this.heldGlass.getVertices());

        // Extract boundaries we can snap to:
        const targetEdges = [];
        const maxDim = bowl.radius * 0.4; // Filter far edges

        // 1. Bowl edges
        for (let i = 0; i < bowl.boundary.length; i++) {
            const p1 = bowl.boundary[i];
            const p2 = bowl.boundary[(i + 1) % bowl.boundary.length];
            const mx = (p1.x + p2.x) / 2;
            const my = (p1.y + p2.y) / 2;
            if (Math.abs(mx - this.x) < maxDim && Math.abs(my - this.y) < maxDim) {
                targetEdges.push({ p1: p1, p2: p2 });
            }
        }
        // 2. Stabilized glass edges
        for (const g of glasses) {
            if (g.isStabilized && g !== this.heldGlass) {
                if (Math.abs(g.cx - this.x) > maxDim || Math.abs(g.cy - this.y) > maxDim) continue;

                const gVerts = g.getVertices();
                for (let i = 0; i < gVerts.length; i++) {
                    const p1 = gVerts[i];
                    const p2 = gVerts[(i + 1) % gVerts.length];
                    targetEdges.push({ p1: p1, p2: p2 });
                }
            }
        }

        // Extract held glass base edges
        const heldEdgesBase = [];
        for (let i = 0; i < heldVertsBase.length; i++) {
            const p1 = heldVertsBase[i];
            const p2 = heldVertsBase[(i + 1) % heldVertsBase.length];
            heldEdgesBase.push({ p1: p1, p2: p2 });
        }

        let bestEval = { score: -Infinity, overlap: 99999, contact: 0 };
        let bestPose = { ...initialPose };

        // Test Edge-to-Edge alignments
        // For every edge of the held piece, try to align it with every target edge
        for (const targetEdge of targetEdges) {
            const tAngle = Math.atan2(targetEdge.p2.y - targetEdge.p1.y, targetEdge.p2.x - targetEdge.p1.x);
            // Midpoint of target edge to snap to
            const tMidX = (targetEdge.p1.x + targetEdge.p2.x) / 2;
            const tMidY = (targetEdge.p1.y + targetEdge.p2.y) / 2;

            for (const heldEdge of heldEdgesBase) {
                const hAngle = Math.atan2(heldEdge.p2.y - heldEdge.p1.y, heldEdge.p2.x - heldEdge.p1.x);

                // Two possible alignments for the edge (parallel or anti-parallel)
                const candidateAngles = [
                    tAngle - hAngle,
                    tAngle - hAngle + Math.PI
                ];

                for (const testR of candidateAngles) {
                    // Rotate held edge points by testR
                    const cosR = Math.cos(testR);
                    const sinR = Math.sin(testR);

                    const rp1x = heldEdge.p1.x * cosR - heldEdge.p1.y * sinR;
                    const rp1y = heldEdge.p1.x * sinR + heldEdge.p1.y * cosR;
                    const rp2x = heldEdge.p2.x * cosR - heldEdge.p2.y * sinR;
                    const rp2y = heldEdge.p2.x * sinR + heldEdge.p2.y * cosR;

                    // Calculate midpoint of rotated held edge
                    const hMidX = (rp1x + rp2x) / 2;
                    const hMidY = (rp1y + rp2y) / 2;

                    // Calculate CX/CY that maps hMid to tMid
                    const testCx = tMidX - hMidX;
                    const testCy = tMidY - hMidY;

                    const testGlass = new Glass(heldVertsBase, this.heldGlass.color);
                    testGlass.cx = testCx;
                    testGlass.cy = testCy;
                    testGlass.rotation = testR;

                    const evalObj = this.evaluatePose(testGlass);
                    if (evalObj.score > bestEval.score) {
                        bestEval = evalObj;
                        bestPose = { x: testCx, y: testCy, r: testR };
                    }
                }
            }
        }

        // Apply best pose from Edge-Matching
        this.heldGlass.cx = bestPose.x;
        this.heldGlass.cy = bestPose.y;
        this.heldGlass.rotation = bestPose.r;
        bestEval = this.evaluatePose(this.heldGlass);

        // Micro-step polish
        const microStepIterations = 30;
        for (let iter = 0; iter < microStepIterations; iter++) {
            const dx = random(-2, 2);
            const dy = random(-2, 2);
            const dr = random(-0.05, 0.05);

            let improving = true;
            let prevEval = bestEval;
            let prevPose = bestPose;
            let maxSteps = 15;

            while (improving && maxSteps > 0) {
                maxSteps--;
                const testGlass = new Glass(heldVertsBase, this.heldGlass.color);
                testGlass.cx = prevPose.x + dx; testGlass.cy = prevPose.y + dy; testGlass.rotation = prevPose.r + dr;

                const newEval = this.evaluatePose(testGlass);
                if (newEval.score > prevEval.score) {
                    prevEval = newEval;
                    prevPose = { x: testGlass.cx, y: testGlass.cy, r: testGlass.rotation };
                } else {
                    improving = false;
                }
            }
            if (prevEval.score > bestEval.score) {
                bestEval = prevEval;
                bestPose = prevPose;
            }
        }

        // Final application
        this.heldGlass.cx = bestPose.x;
        this.heldGlass.cy = bestPose.y;
        this.heldGlass.rotation = bestPose.r;

        const overlapPercent = bestEval.overlap / heldArea;

        // Strict restore on fail
        const failAndRestore = () => {
            this.heldGlass.cx = initialPose.x;
            this.heldGlass.cy = initialPose.y;
            this.heldGlass.rotation = initialPose.r;
            return false;
        };

        if (bestEval.score === -Infinity) return failAndRestore();
        if (overlapPercent > 0.02) return failAndRestore();

        // Contact threshold check (1.2 multiplier)
        if (bestEval.contact / Math.sqrt(heldArea) < 1.2) return failAndRestore();

        return true;
    }

    draw(p) {
        // Draw Larva as a small black dot
        p.noStroke();
        p.fill(0);
        p.circle(this.x, this.y, 6);
    }
}

// helper
function distSq(x1, y1, x2, y2) {
    return (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
}
