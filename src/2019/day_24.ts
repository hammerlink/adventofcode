import fs from 'node:fs';
import { BasicMap, MapEngine, MapLocation } from '../engine/map.engine.ts';
import { assertEquals } from '@std/assert/equals';

enum PositionType {
    Empty,
    Bug,
}

interface ErisPosition {
    type: PositionType;
    nextType?: PositionType;
}

type ErisMap = BasicMap<ErisPosition>;
type Location = MapLocation<ErisPosition>;

const INPUT_PATH = new URL('../data/day_24.input', import.meta.url);

function parseInputToErisMap(rawInput: string): ErisMap {
    const lines = rawInput.split('\n');
    const erisMap = MapEngine.newMap<ErisPosition>();
    for (let y = 0; y < lines.length; y++) {
        const line = lines[y];
        for (let x = 0; x < line.length; x++) {
            const v = line[x];
            let type = PositionType.Empty;
            if (v === '#') type = PositionType.Bug;
            MapEngine.setPointInMap(erisMap, x, y, { type: type });
        }
    }
    return erisMap;
}

const INPUT_MAP = parseInputToErisMap(fs.readFileSync(INPUT_PATH).toString());

MapEngine.printMap(INPUT_MAP, (v) => (v.value.type === PositionType.Bug ? '#' : '.'));

function countNearbyBugs(map: ErisMap, position: Location): number {
    return MapEngine.getAdjacentDirectionsPoints(map, position.x, position.y).filter(
        (x) => x?.value.type === PositionType.Bug,
    ).length;
}

function setNextType(map: ErisMap, position: Location) {
    const currentType = position.value.type;
    const nearbyBugs = countNearbyBugs(map, position);

    if (currentType === PositionType.Bug) {
        position.value.nextType = nearbyBugs !== 1 ? PositionType.Empty : PositionType.Bug;
    } else if (currentType === PositionType.Empty) {
        position.value.nextType = nearbyBugs >= 1 && nearbyBugs <= 2 ? PositionType.Bug : PositionType.Empty;
    }
}

function executeBugCycle(map: ErisMap) {
    MapEngine.iterateMap(map, (position) => {
        setNextType(map, position);
    });

    let changeCount = 0;
    MapEngine.iterateMap(map, (position) => {
        const { nextType, type: currentType } = position.value;
        if (currentType === nextType) return;
        position.value.type = nextType;
        changeCount++;
    });
    return changeCount;
}

function getFingerPrint(map: ErisMap): string {
    let output = '';
    MapEngine.iterateMap(map, (p) => {
        output += p.value.type === PositionType.Bug ? '#' : ' ';
    });
    return output;
}

function getBioDiversityScore(map: ErisMap): number {
    let output = 0;
    MapEngine.iterateMap(map, (p) => {
        if (p.value.type === PositionType.Bug) output += 2 ** (p.y * 5 + p.x);
    });
    return output;
}

function part1() {
    const stateMap: Map<string, { iterations: number[] }> = new Map();
    const erisMap: ErisMap = structuredClone(INPUT_MAP);
    let iteration = 0;
    const fingerPrint = getFingerPrint(erisMap);
    stateMap.set(fingerPrint, { iterations: [iteration] });
    let foundFingerPrint: string | undefined;
    while (true) {
        executeBugCycle(erisMap);
        const fingerPrint = getFingerPrint(erisMap);
        if (stateMap.has(fingerPrint)) {
            foundFingerPrint = fingerPrint;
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
