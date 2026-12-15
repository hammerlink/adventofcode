import { ProgramManager } from '../manager/program.manager.ts';
import { BasicMap, MapEngine, MapLocation } from '../engine/map.engine.ts';
import fs from 'node:fs';
import { assertEquals } from '@std/assert/equals';

export interface ScanLocation {
    value: number;
}

export async function scanPoint(intCode: number[], coords: [number, number]): Promise<number> {
    const program = new ProgramManager(intCode);
    let result = null;
    program.getInput = async () => {
        const value = coords.shift();
        if (value === undefined) throw new Error('no more coords');
        return value;
    };
    program.writeOutput = (value: number) => {
        result = value;
    };
    await program.executeProgram();
    return result;
}

export async function isPointAffected(
    intCode: number[],
    map: BasicMap<ScanLocation>,
    x: number,
    y: number,
): Promise<boolean> {
    let point = MapEngine.getPoint(map, x, y);
    if (!point) {
        const v = await scanPoint(intCode, [x, y]);
        point = MapEngine.setPointInMap(map, x, y, { value: v });
    }
    return point && point.value.value === 1;
}

export async function getScannedPoint(
    intCode: number[],
    map: BasicMap<ScanLocation>,
    x: number,
    y: number,
): Promise<MapLocation<ScanLocation> | null> {
    let point = MapEngine.getPoint(map, x, y);
    if (!point) {
        const v = await scanPoint(intCode, [x, y]);
        point = MapEngine.setPointInMap(map, x, y, { value: v });
    }
    return point;
}

export async function isSantaZone(
    intCode: number[],
    map: BasicMap<ScanLocation>,
    x: number,
    y: number,
    zoneSize: number,
): Promise<boolean> {
    if (!(await isPointAffected(intCode, map, x, y))) return false;
    // Bottom left
    if (!(await isPointAffected(intCode, map, x, y + zoneSize - 1))) return false;
    // Top Right
    if (!(await isPointAffected(intCode, map, x + zoneSize - 1, y))) return false;
    // Bottom Right
    if (!(await isPointAffected(intCode, map, x + zoneSize - 1, y + zoneSize - 1))) return false;
    return true;
}

export function isSantaZoneSync(map: BasicMap<ScanLocation>, startX: number, y: number): boolean {
    for (let x = startX; x < startX + 100; x++) {
        const firstY = y + 100;
        const firstPoint = MapEngine.getPoint(map, x, firstY);
        if (!firstPoint || firstPoint.value.value === 0) return false;
        const point = MapEngine.getPoint(map, x, y);
        if (!point || point.value.value === 0) return false;
    }
    return true;
}

export async function basicScanZone(
    intCode: number[],
    startX = 0,
    startY = 0,
    xSize = 50,
    ySize = 50,
): Promise<BasicMap<ScanLocation>> {
    const map = MapEngine.newMap<ScanLocation>();
    for (let x = startX; x < startX + xSize; x++) {
        if (x % 10 === 0) console.log(`scanning: ${x}`);
        for (let y = startY; y < startY + ySize; y++) {
            const v = await scanPoint(intCode, [x, y]);
            MapEngine.setPointInMap(map, x, y, { value: v });
        }
    }
    return map;
}

function readMap(filePath: URL): BasicMap<ScanLocation> {
    const lines = fs.readFileSync(filePath).toString().split('\n');
    const map = MapEngine.newMap<ScanLocation>();
    lines.forEach((line, y) => {
        for (let x = 0; x < line.length; x++) {
            const value = parseInt(line[x]);
            MapEngine.setPointInMap(map, x, y, { value });
        }
    });
    return map;
}

function isGoodZone(map: BasicMap<ScanLocation>, x: number, y: number, zoneSize: number): boolean {
    zoneSize = zoneSize - 1;
    const original = MapEngine.getPoint(map, x, y);
    if (original.value.value === 0) return false;
    const bottomLeft = MapEngine.getPoint(map, x + zoneSize, y);
    if (!bottomLeft || bottomLeft.value.value === 0) return false;
    const topRight = MapEngine.getPoint(map, x, y + zoneSize);
    if (!topRight || topRight?.value.value === 0) return false;
    const bottomRight = MapEngine.getPoint(map, x + zoneSize, y + zoneSize);
    if (!bottomRight || bottomRight?.value.value === 0) return false;
    return true;
}

function markZone(map: BasicMap<ScanLocation>, startX: number, startY: number, zoneSize: number) {
    for (let x = startX; x < startX + zoneSize; x++)
        for (let y = startY; y < startY + zoneSize; y++) MapEngine.getPoint(map, x, y).value.value = 2;
}

function getDistanceToRoot(x: number, y: number): number {
    // V(x^2 + y ^2)
    return Math.sqrt(Math.pow(x, 2) + Math.pow(y, 2));
}

function getFirstZoneCoords(map: BasicMap<ScanLocation>, zoneSize: number): MapLocation<ScanLocation> | null {
    let output = null;
    let bestDistance: number | null = null;
    for (let y = map.minY; y <= map.maxY; y++) {
        for (let x = map.minX; x <= map.maxX; x++) {
            if (!isGoodZone(map, x, y, zoneSize)) continue;
            const location = MapEngine.getPoint(map, x, y);
            const distance = getDistanceToRoot(location.x, location.y);
            if (bestDistance === null || distance < bestDistance) {
                output = location;
                bestDistance = distance;
            }
        }
    }
    return output;
}

// Skip first 1800
// Keep track of things to skip, on x line, if getting 0 -> go to next line
// On first hit keep going
// Stop when first X distance is higher then current best

async function scanForZone(
    intCode: number[],
    map: BasicMap<ScanLocation>,
    startX = 1800,
    zoneSize = 100,
): Promise<MapLocation<ScanLocation> | null> {
    let output: MapLocation<ScanLocation> | null = null;
    let bestDistance: number | null = null;

    let lastYStart = 0;
    let x = startX;

    while (bestDistance === null || getDistanceToRoot(x, lastYStart) < bestDistance) {
        let y = lastYStart;
        let lostValue = false;
        let gotValue = false;
        while (!lostValue) {
            const scannedPoint = await getScannedPoint(intCode, map, x, y);
            if (scannedPoint?.value.value === 1) {
                if (!gotValue) {
                    lastYStart = y;
                }
                gotValue = true;
            } else if (gotValue) {
                lostValue = true;
            }
            if (await isSantaZone(intCode, map, x, y, zoneSize)) {
                const distance = getDistanceToRoot(x, y);
                if (bestDistance === null || distance < bestDistance) {
                    bestDistance = distance;
                    output = MapEngine.getPoint(map, x, y);
                }
            }
            y++;
        }
        x++;
    }

    return output;
}

const intCode = [
    109, 424, 203, 1, 21102, 11, 1, 0, 1106, 0, 282, 21101, 18, 0, 0, 1106, 0, 259, 2101, 0, 1, 221, 203, 1, 21102, 31,
    1, 0, 1106, 0, 282, 21102, 1, 38, 0, 1105, 1, 259, 20102, 1, 23, 2, 22101, 0, 1, 3, 21101, 0, 1, 1, 21101, 0, 57, 0,
    1106, 0, 303, 1202, 1, 1, 222, 21001, 221, 0, 3, 20102, 1, 221, 2, 21102, 259, 1, 1, 21101, 80, 0, 0, 1105, 1, 225,
    21102, 1, 149, 2, 21101, 0, 91, 0, 1105, 1, 303, 1202, 1, 1, 223, 21002, 222, 1, 4, 21102, 259, 1, 3, 21102, 225, 1,
    2, 21102, 225, 1, 1, 21101, 118, 0, 0, 1105, 1, 225, 20102, 1, 222, 3, 21101, 0, 127, 2, 21102, 133, 1, 0, 1105, 1,
    303, 21202, 1, -1, 1, 22001, 223, 1, 1, 21102, 1, 148, 0, 1106, 0, 259, 1201, 1, 0, 223, 21001, 221, 0, 4, 21002,
    222, 1, 3, 21102, 14, 1, 2, 1001, 132, -2, 224, 1002, 224, 2, 224, 1001, 224, 3, 224, 1002, 132, -1, 132, 1, 224,
    132, 224, 21001, 224, 1, 1, 21101, 195, 0, 0, 106, 0, 108, 20207, 1, 223, 2, 20102, 1, 23, 1, 21101, 0, -1, 3,
    21102, 214, 1, 0, 1106, 0, 303, 22101, 1, 1, 1, 204, 1, 99, 0, 0, 0, 0, 109, 5, 1202, -4, 1, 249, 22102, 1, -3, 1,
    21201, -2, 0, 2, 21201, -1, 0, 3, 21102, 1, 250, 0, 1105, 1, 225, 22102, 1, 1, -4, 109, -5, 2106, 0, 0, 109, 3,
    22107, 0, -2, -1, 21202, -1, 2, -1, 21201, -1, -1, -1, 22202, -1, -2, -2, 109, -3, 2105, 1, 0, 109, 3, 21207, -2, 0,
    -1, 1206, -1, 294, 104, 0, 99, 21202, -2, 1, -2, 109, -3, 2106, 0, 0, 109, 5, 22207, -3, -4, -1, 1206, -1, 346,
    22201, -4, -3, -4, 21202, -3, -1, -1, 22201, -4, -1, 2, 21202, 2, -1, -1, 22201, -4, -1, 1, 22101, 0, -2, 3, 21101,
    343, 0, 0, 1106, 0, 303, 1106, 0, 415, 22207, -2, -3, -1, 1206, -1, 387, 22201, -3, -2, -3, 21202, -2, -1, -1,
    22201, -3, -1, 3, 21202, 3, -1, -1, 22201, -3, -1, 2, 22101, 0, -4, 1, 21102, 1, 384, 0, 1106, 0, 303, 1105, 1, 415,
    21202, -4, -1, -4, 22201, -4, -3, -4, 22202, -3, -2, -2, 22202, -2, -4, -4, 22202, -3, -2, -3, 21202, -4, -1, -2,
    22201, -3, -2, 1, 22102, 1, 1, -4, 109, -5, 2106, 0, 0,
];

async function main() {
    // part 1
    let count = 0;
    for (let x = 0; x < 50; x++) {
        for (let y = 0; y < 50; y++) {
            if ((await scanPoint(intCode, [x, y])) === 1) count++;
        }
    }
    console.log('part 1', count);
    // 112

    const exampleInputPath = new URL('../data/day_19.example.input', import.meta.url);
    const map = readMap(exampleInputPath);
    const firstCoords = getFirstZoneCoords(map, 10);
    console.log(firstCoords);
    const testSearch = await scanForZone(intCode, map, 0, 10);
    markZone(map, testSearch.x, testSearch.y, 10);
    MapEngine.printMap(map, (v) => `${v ? v.value.value : ''}`, false, false);
    const testResult = testSearch.x * 10_000 + testSearch.y;
    assertEquals(testResult, 250020);

    const tryOut = await scanForZone(intCode, MapEngine.newMap(), 1800, 100);
    console.log(tryOut);
    console.log(tryOut.x * 10_000 + tryOut.y);
    // Tested: 20002161, was too high, was an issue of cached data
}

main().catch(console.log);
