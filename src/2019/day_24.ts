import fs from 'node:fs';
import { BasicMap, MapEngine, MapLocation } from '../engine/map.engine.ts';
import { assertEquals } from '@std/assert/equals';

interface ErisPosition {
    isBug: boolean;
    isNextBug?: boolean;
}

interface ErisMap extends BasicMap<ErisPosition> {
    level: number;
    outerMap?: ErisMap;
    innerMap?: ErisMap;
    bugCount: number;
}

type Location = MapLocation<ErisPosition>;

const INPUT_PATH = new URL('../data/day_24.input', import.meta.url);

function parseInputToErisMap(rawInput: string): ErisMap {
    const lines = rawInput.split('\n');
    let bugCounter = 0;
    const erisMap: ErisMap = { ...MapEngine.newMap<ErisPosition>(), level: 0, bugCount: 0 };
    for (let y = 0; y < lines.length; y++) {
        const line = lines[y];
        for (let x = 0; x < line.length; x++) {
            const v = line[x];
            const isBug = v === '#';
            if (isBug) bugCounter++;
            MapEngine.setPointInMap(erisMap, x, y, { isBug });
        }
    }
    erisMap.bugCount = bugCounter;
    return erisMap;
}

const INPUT_MAP = parseInputToErisMap(fs.readFileSync(INPUT_PATH).toString());

function newMap(level: number) {
    const map: ErisMap = { ...MapEngine.newMap(), level, bugCount: 0 };
    for (let y = 0; y < 5; y++) {
        for (let x = 0; x < 5; x++) {
            MapEngine.setPointInMap(map, x, y, { isBug: false });
        }
    }
    return map;
}

MapEngine.printMap(INPUT_MAP, (v) => (v.value.isBug ? '#' : '.'));

function countNearbyBugs(map: ErisMap, position: Location): number {
    return MapEngine.getAdjacentDirectionsPoints(map, position.x, position.y).filter((x) => x?.value.isBug).length;
}

function getRecursiveConnectedTiles(map: ErisMap, position: Location): Location[] {
    let output = MapEngine.getAdjacentDirectionsPoints(map, position.x, position.y).filter(
        (x) => !!x && (x.x !== 2 || x.y !== 2),
    );
    output = output.concat(getInnerConnectedTiles(map, position));
    output = output.concat(getOuterConnectedTiles(map, position));
    return output;
}

function getOuterMap(map: ErisMap): ErisMap {
    if (!map.outerMap) {
        map.outerMap = newMap(map.level + 1);
        map.outerMap.innerMap = map;
    }
    return map.outerMap;
}
function getOuterConnectedTiles(map: ErisMap, position: Location): Location[] {
    // x    y
    // 0    * = left outer (x=1, y=2)
    // *    0 = top outer (x=2, y=1)
    // 4    * = right outer (x=3, y=2)
    // *    4 = bottom outer (x=2, y=3)
    const output = [];
    if (position.x === 0) {
        const outerMap = getOuterMap(map);
        output.push(MapEngine.getPoint(outerMap, 1, 2));
    } else if (position.x === 4) {
        const outerMap = getOuterMap(map);
        output.push(MapEngine.getPoint(outerMap, 3, 2));
    }
    if (position.y === 0) {
        const outerMap = getOuterMap(map);
        output.push(MapEngine.getPoint(outerMap, 2, 1));
    } else if (position.y === 4) {
        const outerMap = getOuterMap(map);
        output.push(MapEngine.getPoint(outerMap, 2, 3));
    }
    return output;
}

function getInnerMap(map: ErisMap): ErisMap {
    if (!map.innerMap) {
        map.innerMap = newMap(map.level - 1);
        map.innerMap.outerMap = map;
    }
    return map.innerMap;
}
function getInnerConnectedTiles(map: ErisMap, position: Location): Location[] {
    // x    y
    // 1    2 = left of middle, (x=0, y=*)
    // 3    2 = right of middle
    // 2    1 = top of middle
    // 2    3 = bottom of middle
    if (position.y === 2) {
        if (position.x === 1) {
            const innerMap = getInnerMap(map);
            return Array.from({ length: 5 }).map((_, y) => MapEngine.getPoint(innerMap, 0, y));
        }
        if (position.x === 3) {
            const innerMap = getInnerMap(map);
            return Array.from({ length: 5 }).map((_, y) => MapEngine.getPoint(innerMap, 4, y));
        }
    }
    if (position.x === 2) {
        if (position.y === 1) {
            const innerMap = getInnerMap(map);
            return Array.from({ length: 5 }).map((_, x) => MapEngine.getPoint(innerMap, x, 0));
        }
        if (position.y === 3) {
            const innerMap = getInnerMap(map);
            return Array.from({ length: 5 }).map((_, x) => MapEngine.getPoint(innerMap, x, 4));
        }
    }

    return [];
}

function setNextType(map: ErisMap, position: Location) {
    const isBug = position.value.isBug;
    const nearbyBugs = countNearbyBugs(map, position);

    if (isBug) {
        position.value.isNextBug = nearbyBugs === 1;
    } else {
        position.value.isNextBug = nearbyBugs >= 1 && nearbyBugs <= 2;
    }
}

function executeBugCycle(map: ErisMap) {
    MapEngine.iterateMap(map, (position) => {
        setNextType(map, position);
    });

    MapEngine.iterateMap(map, (position) => {
        const { isNextBug: nextType, isBug: currentType } = position.value;
        if (currentType === nextType) return;
        position.value.isBug = nextType;
    });
}

function iterateRecursiveMaps(map: ErisMap, callback: (map: ErisMap) => void) {
    callback(map);
    // walk outer path
    let currentMap = map.outerMap;
    while (currentMap) {
        callback(currentMap);
        currentMap = currentMap.outerMap;
    }
    // walk inner path
    currentMap = map.innerMap;
    while (currentMap) {
        callback(currentMap);
        currentMap = currentMap.innerMap;
    }
}

function executeRootBugCycle(map: ErisMap) {
    iterateRecursiveMaps(map, setNextRecursiveState);
    iterateRecursiveMaps(map, updateRecursiveState);
}

function setNextRecursiveState(map: ErisMap) {
    if (!map.bugCount && !map.outerMap?.bugCount && !map.innerMap?.bugCount) {
        return; // prevent creating new maps as this will contain no updates
    }
    MapEngine.iterateMap(map, (position) => {
        if (position.x === 2 && position.y === 2) return; // skip middle
        const connectedTiles = getRecursiveConnectedTiles(map, position);
        const isBug = position.value.isBug;
        const nearbyBugs = connectedTiles.filter((x) => x.value.isBug).length;

        if (isBug) {
            position.value.isNextBug = nearbyBugs === 1;
        } else {
            position.value.isNextBug = nearbyBugs >= 1 && nearbyBugs <= 2;
        }
    });
}

function updateRecursiveState(map: ErisMap) {
    MapEngine.iterateMap(map, (position) => {
        if (position.x === 2 && position.y === 2) return; // skip middle
        if (position.value.isNextBug === undefined) return;
        const { isNextBug, isBug } = position.value;
        if (isBug === isNextBug) return; // identical values
        if (isNextBug) map.bugCount++;
        else map.bugCount--;
        position.value.isBug = isNextBug;
        delete position.value.isNextBug;
    });
}

function getFingerPrint(map: ErisMap): string {
    let output = '';
    MapEngine.iterateMap(map, (p) => {
        output += p.value.isBug ? '#' : ' ';
    });
    return output;
}

function getBioDiversityScore(map: ErisMap): number {
    let output = 0;
    MapEngine.iterateMap(map, (p) => {
        if (p.value.isBug) output += 2 ** (p.y * 5 + p.x);
    });
    return output;
}

function part1() {
    const stateMap: Map<string, { iterations: number[] }> = new Map();
    const erisMap: ErisMap = structuredClone(INPUT_MAP);
    let iteration = 0;
    const fingerPrint = getFingerPrint(erisMap);
    stateMap.set(fingerPrint, { iterations: [iteration] });
    while (true) {
        executeBugCycle(erisMap);
        const fingerPrint = getFingerPrint(erisMap);
        if (stateMap.has(fingerPrint)) {
            stateMap.get(fingerPrint).iterations.push(iteration);
            break;
        } else {
            stateMap.set(fingerPrint, { iterations: [iteration] });
        }
        iteration++;
    }
    console.log(`part1`, getBioDiversityScore(erisMap));
}

assertEquals(
    getBioDiversityScore(
        parseInputToErisMap(`.....
.....
.....
#....
.#...
`),
    ),
    2129920,
);

part1();

function executeCycles(amount: number, erisMap: ErisMap) {
    for (let i = 0; i < amount; i++) {
        executeRootBugCycle(erisMap);
    }
    let totalBugs = 0;
    iterateRecursiveMaps(erisMap, (map) => {
        totalBugs += map.bugCount || 0;
    });
    return totalBugs;
}

assertEquals(
    executeCycles(
        10,
        parseInputToErisMap(`....#
#..#.
#..##
..#..
#....
`),
    ),
    99,
);

function part2() {
    console.log(`part 2`, executeCycles(200, structuredClone(INPUT_MAP)));
}

part2();
