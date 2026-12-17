import fs from 'node:fs';
import { BasicMap, MapEngine, MapLocation } from '../engine/map.engine.ts';
import { assert } from '@std/assert/assert';
import { assertEquals } from '@std/assert/equals';

enum PlutoType {
    Step,
    Wall,
    Void,
    PortalPart, // [A-Z], excluding step
}
enum GateDirection {
    Inwards = 'Inwards',
    Outwards = 'Outwards',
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
    gateCode: string;
    verboseCode: string;
    direction: GateDirection;
    codeLocations: [Location, Location];
    stepLocation: Location;
    directLinks: { [code: string]: { steps: number; gate: PortalGate } };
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

interface Gate {
    code: string;
    gate: PortalGate;
    linkedGate?: PortalGate;
    /** Contains mapGateCode */
    codeDistances: { [code: string]: { steps: number; level: number } }; // distance
}
interface GateMap {
    [gateCode: string]: Gate;
}

const ROOT_CODES = ['AA', 'ZZ'];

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

// Raycast to see if anything other then void hits
function getGateDirection(map: Map, stepLocation: Location, gateLocation: Location): GateDirection {
    const deltaX = gateLocation.x - stepLocation.x;
    const deltaY = gateLocation.y - stepLocation.y;
    let x = gateLocation.x + deltaX * 2;
    let y = gateLocation.y + deltaY * 2; // start at position out of the portal gate

    while (MapEngine.isInBounds(map, x, y)) {
        const point = MapEngine.getPoint(map, x, y);
        if (point && point.value.type !== PlutoType.Void) {
            return GateDirection.Inwards;
        }
        x += deltaX;
        y += deltaY;
    }
    return GateDirection.Outwards;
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

        const deltaX = nearbySteps[0].x - location.x;
        const deltaY = nearbySteps[0].y - location.y;
        let code = `${portalParts[0].value.char}${location.value.char}`;
        if (deltaX < 0 || deltaY < 0) {
            // left | up
            code = `${location.value.char}${portalParts[0].value.char}`;
        }
        const direction = getGateDirection(map, nearbySteps[0], location);
        const portalCode = code.split('').sort().join('');
        const portal: PortalGate = {
            code: portalCode,
            gateCode: getGateCode(portalCode, direction),
            verboseCode: code,
            direction,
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
        if (ROOT_CODES.includes(code)) {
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

    // Map gates directly
    Object.values(portalMap).forEach((portal) => {
        portal.gates.forEach((gate) => {
            Object.entries(gate.directLinks).forEach(([code, { steps }]) => {
                assert(code !== gate.code, `Code shouldn't be equal ${code} - ${gate.code}`);
                trySetCodeDistance(portalMap, portal.code, code, steps);
            });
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
                gate: otherPortalGate,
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

function connectAll(portalMap: PortalMap) {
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
                    if (trySetCodeDistance(portalMap, portal.code, code, totalSteps)) {
                        hasChanged = true;
                    }
                });
            });
        });
    }
}

function trySetCodeDistance(portalMap: PortalMap, code: string, otherCode: string, steps: number): boolean {
    let changed = false;
    assert(!!portalMap[code], `couldn't find value for ${code}`);
    assert(!!portalMap[otherCode], `couldn't find value for ${otherCode}`);
    let distances = portalMap[code].codeDistances;
    if (!distances[otherCode] || distances[otherCode].steps > steps) {
        distances[otherCode] = { steps };
        changed = true;
    }

    distances = portalMap[otherCode].codeDistances;
    if (!distances[code] || distances[code].steps > steps) {
        distances[code] = { steps };
    }
    return changed;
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
    const portalMap = linkPortals(listPortals(map));
    mapDirectLinks(map, portalMap);
    connectAll(portalMap);
    return portalMap['AA'].codeDistances['ZZ'].steps;
}

// BUILD UP PART 2 structure

function linkGatePortals(gates: PortalGate[]): GateMap {
    const output: GateMap = {};
    gates.forEach((gate) => {
        if (output[gate.gateCode]) return;
        if (ROOT_CODES.includes(gate.code)) {
            output[gate.gateCode] = { code: gate.gateCode, gate, codeDistances: {} };
            return;
        }
        const linkedCode = getLinkedGateCode(gate);
        const linkedGate = gates.find((x) => x.gateCode === linkedCode && x !== gate);
        assert(!!linkedGate, `counter part not found for ${linkedCode}`);
        output[gate.gateCode] = { code: gate.gateCode, gate, linkedGate, codeDistances: {} };
    });
    return output;
}

function mapDirectGateLinks(map: Map, gateMap: GateMap) {
    Object.values(gateMap).forEach((gate) => {
        walkAllGatePaths(map, gate.gate, [gate.gate.stepLocation]);
    });
}

function walkAllGatePaths(map: Map, portalGate: PortalGate, path: Location[]) {
    assert(path.length > 0, `path must be high enough`);
    const location = path.at(-1);
    location.value.visitedKey = path;
    const otherPortalGate = location.value.portalGate;
    if (otherPortalGate && otherPortalGate !== portalGate) {
        const steps = path.length - 1;

        if (!portalGate.directLinks[otherPortalGate.gateCode]) {
            portalGate.directLinks[otherPortalGate.gateCode] = {
                steps,
                gate: otherPortalGate,
            };
        } else if (portalGate.directLinks[otherPortalGate.gateCode].steps < steps) {
            portalGate.directLinks[otherPortalGate.gateCode].steps = steps;
        }
    }

    const steps = MapEngine.getAdjacentDirectionsPoints(map, location.x, location.y).filter(
        (x) => x.value.type === PlutoType.Step && x.value.visitedKey !== path && x !== portalGate.stepLocation,
    );
    for (let i = 0; i < steps.length; i++) {
        path.push(steps[i]);
        walkAllGatePaths(map, portalGate, path);
        path.pop();
    }
}

function getGateCode(portalCode: string, direction: GateDirection): string {
    if (ROOT_CODES.includes(portalCode)) return portalCode;
    return `${portalCode}(${direction})`;
}
function getLinkedGateCode(gate: PortalGate): string {
    const linkedDirection = gate.direction === GateDirection.Inwards ? GateDirection.Outwards : GateDirection.Inwards;
    return getGateCode(gate.code, linkedDirection);
}

function getMapGateCode(gate: PortalGate, level: number): string {
    return `${getGateCode(gate.code, gate.direction)}-${level}`;
}
function convertToGateCode(mapGateCode: string): { gateCode: string; level: number } {
    const parts = mapGateCode.split('-');
    return { gateCode: parts[0], level: parseInt(parts[1]) };
}

function isGateAccessible(gate: PortalGate, level: number): boolean {
    return (
        gate.direction === GateDirection.Inwards ||
        (level === 0 && ROOT_CODES.includes(gate.code)) ||
        (level > 0 && !ROOT_CODES.includes(gate.code))
    );
}

type GatePath = {
    gate: PortalGate;
    level: number;
    totalSteps: number;
    gateMapCodes: { code: string; totalSteps: number }[];
};
function trySetGateDistance(gateMap: GateMap, toGate: GatePath): boolean {
    let changed = false;

    const rootMapGateCode = toGate.gateMapCodes[0].code;
    const { gateCode: rootGateCode } = convertToGateCode(rootMapGateCode);
    const distances = gateMap[rootGateCode].codeDistances;
    const otherMapGateCode = getMapGateCode(toGate.gate, toGate.level);
    if (!distances[otherMapGateCode] || toGate.totalSteps < distances[otherMapGateCode].steps) {
        distances[otherMapGateCode] = { steps: toGate.totalSteps, level: toGate.level };
        changed = true;
        // connect other if possible
        const otherRootGateCode = ROOT_CODES.find((x) => x !== rootGateCode);
        const otherRootGateMapCode = `${otherRootGateCode}-0`;
        if (gateMap[otherRootGateCode].codeDistances[otherMapGateCode]) {
            const totalSteps = gateMap[otherRootGateCode].codeDistances[otherMapGateCode].steps + toGate.totalSteps;
            if (
                !gateMap[rootGateCode].codeDistances[otherRootGateMapCode] ||
                totalSteps < gateMap[rootGateCode].codeDistances[otherRootGateMapCode].steps
            ) {
                gateMap[rootGateCode].codeDistances[otherRootGateMapCode] = {
                    steps: totalSteps,
                    level: 0,
                };
                gateMap[otherRootGateCode].codeDistances[rootMapGateCode] = {
                    steps: totalSteps,
                    level: 0,
                };
                console.log(`connection made ${totalSteps}!!`);
            }
        }
    }

    return changed;
}

function buildRecursivePaths(gateMap: GateMap) {
    let currentGates: GatePath[] = [];
    // Initialize first gates from ROOT_CODES
    Object.values(gateMap).forEach((gateEntry) => {
        if (!ROOT_CODES.includes(gateEntry.code)) return;
        const gate = gateEntry.gate;
        const rootGatePath: GatePath = {
            gate,
            level: 0,
            totalSteps: 0,
            gateMapCodes: [{ code: getMapGateCode(gate, 0), totalSteps: 0 }],
        };
        Object.entries(gate.directLinks).forEach(([code, { steps, gate: otherGate }]) => {
            if (!isGateAccessible(otherGate, 0)) return;
            assert(code !== gate.code, `Code shouldn't be equal ${code} - ${gate.code}`);
            // Save the distances on both gates, to avoid doing unnecessary paths

            const otherGateMapCodes = [
                ...rootGatePath.gateMapCodes,
                { code: getMapGateCode(otherGate, 0), totalSteps: steps },
            ];
            trySetGateDistance(gateMap, {
                gate: otherGate,
                level: 0,
                totalSteps: steps,
                gateMapCodes: otherGateMapCodes,
            });
            const otherMapGate = gateMap[otherGate.gateCode];
            if (otherMapGate.linkedGate) {
                const linkedGatePath = {
                    gate: otherMapGate.linkedGate,
                    level: 1,
                    totalSteps: steps + 1,
                    gateMapCodes: [
                        ...otherGateMapCodes,
                        { code: getMapGateCode(otherMapGate.linkedGate, 1), totalSteps: steps + 1 },
                    ],
                };
                if (trySetGateDistance(gateMap, linkedGatePath)) {
                    currentGates.push(linkedGatePath);
                }
            }
        });
    });

    let newGates: GatePath[] = [];
    while (currentGates.length) {
        newGates = [];
        // Apply direct links on currentGates
        currentGates.forEach((gatePath) => {
            const { gate, level } = gatePath;
            Object.values(gate.directLinks).forEach(({ steps, gate: otherGate }) => {
                if (!isGateAccessible(otherGate, level)) return;
                const otherMapGateCode = getMapGateCode(otherGate, level);
                const otherGateMapCodes = [...gatePath.gateMapCodes, { code: otherMapGateCode, totalSteps: steps }];
                trySetGateDistance(gateMap, {
                    gate: otherGate,
                    level,
                    totalSteps: gatePath.totalSteps + steps,
                    gateMapCodes: otherGateMapCodes,
                });
                const otherMapGate = gateMap[otherGate.gateCode];
                const linkedLevel = level + (otherGate.direction === GateDirection.Outwards ? -1 : 1);
                if (!otherMapGate.linkedGate) return;
                const linkedGatePath: GatePath = {
                    gate: otherMapGate.linkedGate,
                    level: linkedLevel,
                    totalSteps: gatePath.totalSteps + steps + 1,
                    gateMapCodes: [
                        ...otherGateMapCodes,
                        { code: getMapGateCode(otherMapGate.linkedGate, linkedLevel), totalSteps: steps + 1 },
                    ],
                };

                if (otherMapGate.linkedGate && trySetGateDistance(gateMap, linkedGatePath)) {
                    // Only keep the gates that went through the portal
                    newGates.push(linkedGatePath);
                }
            });
        });

        // End of while sequence
        if (gateMap['AA']?.codeDistances['ZZ-0']?.steps !== undefined) {
            return;
        }
        currentGates = newGates;
    }
}

function part2(inputPath: URL) {
    const input = fs.readFileSync(inputPath).toString();
    const lines = input.split('\n');
    const map: Map = MapEngine.newMap();
    lines.forEach((line, y) => {
        for (let x = 0; x < line.length; x++) {
            MapEngine.setPointInMap(map, x, y, parsePlutoCell(line[x]));
        }
    });
    const gateMap = linkGatePortals(listPortals(map));
    mapDirectGateLinks(map, gateMap);
    buildRecursivePaths(gateMap);
    return gateMap['AA'].codeDistances['ZZ-0']?.steps || -1;
}

const example1Path = new URL('../data/day_20.example1.input', import.meta.url);
assertEquals(part1(example1Path), 23);

const inputPath = new URL('../data/day_20.input', import.meta.url);
console.log(part1(inputPath));

const example2Path = new URL('../data/day_20.example2.input', import.meta.url);
assertEquals(part2(example2Path), 396);

console.log(part2(inputPath));
