import fs from 'node:fs';
import { BasicMap, MapEngine, MapLocation } from '../engine/map.engine.ts';
import { assert } from '@std/assert/assert';
import { assertEquals } from '@std/assert/equals';
// start is AA. (any direction)
// end is .ZZ (any direction)
// all portals are [A-Z][A-Z]. & have a counter part .[A-Z][A-Z]
//
// map all Portals with coordinates of the step(.)
// walk through all steps (no backtracking) to get the distances between all portal ends

enum PlutoType {
    Step,
    Wall,
    Void,
    PortalPart, // [A-Z], excluding step
}
interface PlutoCell {
    char: string;
    type: PlutoType;
    visitedKey?: Location[]; // add a reference to an array, easy to check if it is identical
    portalGate?: PortalGate;
}
type Location = MapLocation<PlutoCell>;
type Map = BasicMap<PlutoCell>;
interface PortalGate {
    code: string; // [A-Z][A-Z]
    codeLocations: [Location, Location];
    stepLocation: Location;
    directLinks: { [code: string]: { steps: number } };
}
interface Portal {
    code: string;
    gates: [PortalGate, PortalGate] | [PortalGate];
    codeDistances: { [code: string]: { steps: number } }; // distance
}
interface PortalMap {
    // code ( lowest by < )
    [portalCode: string]: Portal;
}

function parsePlutoCell(char: string): PlutoCell {
    let type = PlutoType.Void;
    switch (char) {
        case '#':
            type = PlutoType.Wall;
            break;
        case '.':
            type = PlutoType.Step;
            break;
        case ' ':
            type = PlutoType.Void;
            break;
        default:
            type = PlutoType.PortalPart;
    }

    return {
        char,
        type,
    };
}

function listPortals(map: Map): PortalGate[] {
    const output: PortalGate[] = [];
    // Scanned, PortalParts never touch other portal parts, and only one step
    MapEngine.iterateMap(map, (location) => {
        if (location?.value.type !== PlutoType.PortalPart) return;
        const adjacents = MapEngine.getAdjacentPoints(map, location.x, location.y);
        const nearbySteps = adjacents.filter((x) => x?.value.type === PlutoType.Step);
        assert(nearbySteps.length <= 1, `Can not exceed more then 1 step nearby`);
        if (!nearbySteps.length) return;
        const portalParts = adjacents.filter((x) => x?.value.type === PlutoType.PortalPart);
        assert(portalParts.length <= 1, `Can not exceed more then 1 part nearby`);

        const code = `${portalParts[0].value.char}${location.value.char}`;
        const portal: PortalGate = {
            code: code.split('').sort().join(''),
            codeLocations: [portalParts[0], location],
            stepLocation: nearbySteps[0],
            directLinks: {},
        };
        nearbySteps[0].value.portalGate = portal;
        output.push(portal);
    });
    return output;
}

function linkPortals(gates: PortalGate[]): PortalMap {
    const output: PortalMap = {};
    gates.forEach((gate) => {
        const code = gate.code.split('').sort().join('');
        if (output[code]) return;
        if (['AA', 'ZZ'].includes(code)) {
            output[code] = { code, gates: [gate], codeDistances: {} };
            return;
        }
        const counterPart = gates.find((x) => x.code === code && x !== gate);
        assert(!!counterPart, `counter part not found for ${code}`);
        output[code] = { code, gates: [gate, counterPart], codeDistances: {} };
    });
    return output;
}

function mapDirectLinks(map: Map, portalMap: PortalMap) {
    Object.values(portalMap).forEach((portal) => {
        portal.gates.forEach((gate) => {
            walkAllPaths(map, gate, [gate.stepLocation]);
        });
    });
}

function walkAllPaths(map: Map, portalGate: PortalGate, path: Location[]) {
    assert(path.length > 0, `path must be high enough`);
    const location = path.at(-1);
    location.value.visitedKey = path;
    const otherPortalGate = location.value.portalGate;
    if (otherPortalGate && otherPortalGate !== portalGate) {
        const steps = path.length - 1;

        if (!portalGate.directLinks[otherPortalGate.code]) {
            portalGate.directLinks[otherPortalGate.code] = {
                steps,
            };
        } else if (portalGate.directLinks[otherPortalGate.code].steps < steps) {
            portalGate.directLinks[otherPortalGate.code].steps = steps;
        }
    }

    const steps = MapEngine.getAdjacentDirectionsPoints(map, location.x, location.y).filter(
        (x) => x.value.type === PlutoType.Step && x.value.visitedKey !== path && x !== portalGate.stepLocation,
    );
    for (let i = 0; i < steps.length; i++) {
        path.push(steps[i]);
        walkAllPaths(map, portalGate, path);
        path.pop();
    }
}

function trySetCodeDistance(portal: Portal, code: string, steps: number) {
    if (!portal.codeDistances[code] || steps < portal.codeDistances[code].steps) {
        portal.codeDistances[code] = { steps };
        return true;
    }
    return false;
}

function connectAll(portalMap: PortalMap) {
    // Map gates directly
    Object.values(portalMap).forEach((portal) => {
        portal.gates.forEach((gate) => {
            Object.entries(gate.directLinks).forEach(([code, { steps }]) => {
                assert(code !== gate.code, `Code shouldn't be equal ${code} - ${gate.code}`);
                trySetCodeDistance(portal, code, steps);
            });
        });
    });

    // Map all gates one deep
    let hasChanged = true;
    while (hasChanged) {
        hasChanged = false;
        // Iterate root portals
        Object.entries(portalMap).forEach(([portalCode, portal]) => {
            // Iterate known connections
            Object.entries(portal.codeDistances).forEach(([directCode, { steps }]) => {
                if (directCode === portalCode) return;
                // Check connections of connection
                Object.entries(portalMap[directCode].codeDistances).forEach(([code, { steps: connectedSteps }]) => {
                    if (code === portalCode) return;
                    const totalSteps = steps + connectedSteps + 1;
                    // console.log(`try set extra distance ${portal.code} - ${} - ${code}: ${totalSteps}`);
                    if (trySetCodeDistance(portal, code, totalSteps)) {
                        hasChanged = true;
                        // console.log(`set extra distance ${portal.code}-${directCode}-${code}: ${totalSteps}`);
                    }
                });
            });
        });
    }
}

function part1(inputPath: URL) {
    const input = fs.readFileSync(inputPath).toString();
    const lines = input.split('\n');
    const map: Map = MapEngine.newMap();
    lines.forEach((line, y) => {
        for (let x = 0; x < line.length; x++) {
            MapEngine.setPointInMap(map, x, y, parsePlutoCell(line[x]));
        }
    });
    // MapEngine.printMap(map, (v) => (v ? v.value.char : ' '));
    const portalMap = linkPortals(listPortals(map));
    mapDirectLinks(map, portalMap);
    connectAll(portalMap);
    return portalMap['AA'].codeDistances['ZZ'].steps;
    // console.log(portalMap);
    // search all portals, take the one with lowest char first
}

const example1Path = new URL('../data/day_20.example1.input', import.meta.url);
assertEquals(part1(example1Path), 23);

const inputPath = new URL('../data/day_20.input', import.meta.url);
console.log(part1(inputPath));
