// sketch.js

let bowl;
let glasses = [];
let larvae = [];
let N = 46;
let k = 20;
let isStarted = false;
let isCompleted = false;

function setup() {
    const availableWidth = windowWidth - 300; // Leave room for sidebar
    const availableHeight = windowHeight;
    const canvas = createCanvas(availableWidth, availableHeight);
    canvas.parent('canvas-container');

    const radius = Math.min(availableWidth, availableHeight) * 0.45;
    bowl = new Bowl(radius, availableWidth / 2, availableHeight / 2, 'quarter-circle');

    // Setup UI hooks
    const startBtn = document.getElementById('btn-start');
    startBtn.addEventListener('click', () => {
        N = parseInt(document.getElementById('input-n').value) || 46;
        k = parseInt(document.getElementById('input-k').value) || 20;
        const shapeType = document.getElementById('select-bowl').value;

        bowl = new Bowl(radius, availableWidth / 2, availableHeight / 2, shapeType);

        // Reset everything
        generateGlasses();
        generateLarvae();
        isStarted = true;
        isCompleted = false;

        startBtn.innerText = "Restart Simulation";
    });
}

function generateGlasses() {
    glasses = [];

    let polys = [bowl.boundary];

    const slicePolygon = (poly) => {
        const centroid = GEOM.calculateCentroid(poly);
        const cx = centroid.x;
        const cy = centroid.y;

        let maxDistSq = 0;
        let longestAngle = 0;
        for (let i = 0; i < poly.length; i++) {
            for (let j = i + 1; j < poly.length; j++) {
                const dx = poly[j].x - poly[i].x;
                const dy = poly[j].y - poly[i].y;
                const distSq = dx * dx + dy * dy;
                if (distSq > maxDistSq) {
                    maxDistSq = distSq;
                    longestAngle = Math.atan2(dy, dx);
                }
            }
        }

        // Cut perpendicular to the longest axis
        const angle = longestAngle + Math.PI / 2 + random(-0.2, 0.2);
        const R = 2000;
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        const nx = -dy;
        const ny = dx;

        const clipA = [
            { x: cx - dx * R, y: cy - dy * R },
            { x: cx + dx * R, y: cy + dy * R },
            { x: cx + dx * R + nx * R, y: cy + dy * R + ny * R },
            { x: cx - dx * R + nx * R, y: cy - dy * R + ny * R }
        ];

        const clipB = [
            { x: cx - dx * R, y: cy - dy * R },
            { x: cx - dx * R - nx * R, y: cy - dy * R - ny * R },
            { x: cx + dx * R - nx * R, y: cy + dy * R - ny * R },
            { x: cx + dx * R, y: cy + dy * R }
        ];

        const resA = GEOM.clipPolygons(poly, clipA, ClipperLib.ClipType.ctIntersection);
        const resB = GEOM.clipPolygons(poly, clipB, ClipperLib.ClipType.ctIntersection);
        return [...resA, ...resB];
    };

    while (polys.length < N) {
        let largestIdx = 0;
        let maxDiag = -1;
        for (let i = 0; i < polys.length; i++) {
            let mx = Infinity, Mx = -Infinity, my = Infinity, My = -Infinity;
            for (let p of polys[i]) {
                mx = Math.min(mx, p.x); Mx = Math.max(Mx, p.x);
                my = Math.min(my, p.y); My = Math.max(My, p.y);
            }
            const diag = (Mx - mx) * (Mx - mx) + (My - my) * (My - my);
            if (diag > maxDiag) {
                maxDiag = diag;
                largestIdx = i;
            }
        }
        const pToSlice = polys[largestIdx];
        polys.splice(largestIdx, 1);

        const newPolys = slicePolygon(pToSlice);
        if (newPolys.length > 0) {
            polys.push(...newPolys);
        } else {
            polys.push(pToSlice);
            break;
        }
    }

    // Spawn pieces slightly closer to the center to prevent them from
    // instantly touching the walls and being misidentified as "parked" 
    const hw = bowl.radius * 0.7;
    const hh = bowl.radius * 0.7;

    const spawnGlassSafely = (g) => {
        let safe = false;
        let attempts = 0;
        while (!safe && attempts < 2000) {
            attempts++;
            const rx = bowl.cx + random(-hw, hw);
            const ry = bowl.cy + random(-hh, hh);
            const rr = random(PI * 2);

            const testGlass = new Glass(g.baseVertices, g.color);
            testGlass.cx = rx; testGlass.cy = ry; testGlass.rotation = rr;

            if (bowl.isFullyInside(testGlass.getVertices())) {
                g.cx = rx; g.cy = ry; g.rotation = rr;
                safe = true;
            }
        }
        if (!safe) {
            // Fallback grid search
            for (let x = -hw; x < hw && !safe; x += 20) {
                for (let y = -hh; y < hh && !safe; y += 20) {
                    for (let r = 0; r < Math.PI * 2 && !safe; r += Math.PI / 4) {
                        const testGlass = new Glass(g.baseVertices, g.color);
                        testGlass.cx = bowl.cx + x; testGlass.cy = bowl.cy + y; testGlass.rotation = r;
                        if (bowl.isFullyInside(testGlass.getVertices())) {
                            g.cx = bowl.cx + x; g.cy = bowl.cy + y; g.rotation = r;
                            safe = true;
                        }
                    }
                }
            }
        }
        return safe;
    };

    for (let i = 0; i < Math.min(N, polys.length); i++) {
        const newGlass = new Glass(polys[i], [random(100, 255), random(100, 255), random(100, 255)]);
        if (spawnGlassSafely(newGlass)) {
            glasses.push(newGlass);
        }
    }

    for (let i = 0; i < k; i++) {
        if (glasses.length === 0) break;
        const randGlass = glasses[Math.floor(Math.random() * glasses.length)];
        const scaleX = random(0.8, 1.2);
        const scaleY = random(0.8, 1.2);
        const clonedGeom = randGlass.baseVertices.map(v => ({
            x: v.x * scaleX,
            y: v.y * scaleY
        }));
        const newExtra = new Glass(clonedGeom, [200, 200, 200]);
        if (spawnGlassSafely(newExtra)) {
            glasses.push(newExtra);
        }
    }
}

function generateLarvae() {
    larvae = [];
    for (let i = 0; i < N; i++) {
        // Random position inside bowl
        let lx, ly;
        do {
            lx = bowl.cx + random(-bowl.radius, bowl.radius);
            ly = bowl.cy + random(-bowl.radius, bowl.radius);
        } while (!GEOM.pointInPolygon({ x: lx, y: ly }, bowl.boundary));

        larvae.push(new Larva(lx, ly, bowl.radius));
    }
}

function checkCompletion() {
    let activePieces = 0;

    // Check if there are any pieces left that can be parked
    for (const g of glasses) {
        if (!g.isStabilized && !g.abandoned) {
            activePieces++;
        }
    }

    // Check if any larva is still actively holding a piece
    let larvaeBusy = false;
    for (const l of larvae) {
        if (l.heldGlass) {
            larvaeBusy = true;
            break;
        }
    }

    // The simulation physically ends when there is nothing left to do
    return activePieces === 0 && !larvaeBusy;
}

function draw() {
    background(240);

    if (!isStarted) {
        fill(100);
        textSize(24);
        textAlign(CENTER, CENTER);
        text("Configure parameters and click Start", width / 2, height / 2);
        return;
    }

    if (isCompleted) {
        background(240);
        bowl.draw(window);

        let parkedCount = 0;
        for (const g of glasses) {
            if (!g.abandoned) {
                g.draw(window);
            }
            if (g.isStabilized) parkedCount++;
        }

        // Removed dark overlay

        fill(0, 150, 0); // Darker green for visibility on light background
        textSize(36);
        textAlign(CENTER, BOTTOM);
        text("SESSION COMPLETE", width / 2, height - 50);

        fill(50);
        textSize(22);
        // We still calculate against total glasses, or maybe total valid glasses?
        // Let's keep the existing format but at the bottom.
        text(`Successfully Parked: ${parkedCount} / ${glasses.length} pieces`, width / 2, height - 20);

        return;
    }

    background(240);

    for (const l of larvae) {
        if (typeof l.update === 'function') {
            l.update();
        }
    }

    // After all larvae update, check global completion condition
    // To save performance, maybe check every 60 frames (1 second)
    if (frameCount % 60 === 0) {
        if (checkCompletion()) {
            isCompleted = true;
        }
    }

    bowl.draw(window);

    for (const g of glasses) {
        g.draw(window);
    }

    for (const l of larvae) {
        l.draw(window);
    }
}
