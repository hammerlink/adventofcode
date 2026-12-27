import fs from 'node:fs';
import { ProgramManager } from '../manager/program.manager.ts';
import readline from 'node:readline';
import { BasicMap, Location, MapEngine } from '../engine/map.engine.ts';

// recap: i finished this day by "playing" it as a cli game
// below here you can find my notes during my playthrough
// I probably should have approached this with a programming mind set
// But it was kind of fun, and I noted to myself that if there were multiple
// doors that I would start doing it with a coding approach.
// As I left my notes here, you can assume what happened ;)
//
// ============================= notes =============================
// bad items:
// photons
// molten lava
// giant electromagnet
// infinite loop
// escape pod
//
//
// too heavy
// fuel cell
//
// too light
// 1 festive hat
// 2 food ration
// 3 hologram
// 4 space heater
// 5 space law space brochure
// 6 spool of cat6
// 7 tambourine
//
// 1 + 2 < desired
// 1 + 2 + 3 < desired
// 1 + 2 + 3 + 4 < desired
// 1 + 2 + 3 + 4 + 5 > desired
// 1 + 2 + 3 + 4 + 6 < desired
// 1 + 2 + 3 + 4 + 6 + 7 < desired
// 5 < descired
// 5 + 1 > descired
// 5 + 2 < descired
// 5 + 3 < descired
// 5 + 4 < descired
// 5 + 6 < descired
// 5 + 7 < descired
// 5 + 2 + 3 < descired
// 5 + 2 + 4 < descired
// 5 + 2 + 6 < descired
// 5 + 2 + 7 < descired
// 5 + 2 + 3 + 4 < descired
// 5 + 2 + 3 + 6 < descired
// 5 + 2 + 3 + 7 < descired
// 5 + 2 + 3 + 4 + 6 > descired
// 5 + 2 + 3 + 4 + 7 < descired
// 5 + 2 + 3 + 4 + 6 + 7 > descired
// 5 + 2 + 4 + 6 < descired
// 5 + 2 + 3 + 6 < descired
// 5 + 6 + 2 < descired
// 5 + 6 + 3 < descired
// 5 + 6 + 4 < descired
// 5 + 6 + 7 < descired
// 5 + 6 + 7 + 2 < descired
// 5 + 6 + 7 + 3 < descired
// 5 + 6 + 7 + 4 < descired
// 5 + 6 + 7 + 4 + 3 > descired
// 5 + 6 + 7 + 2 + 3 < descired
// 5 + 6 + 7 + 2 + 4 < descired
// 5 + 6 + 3 + 2 + 4 > descired
// 5 + 6 + 3 + 2 < descired
// 5 + 6 + 3 + 4 = result

// const directions = ['north', 'south', 'east', 'west'];
type Cell = { visited?: boolean };
interface GameMap extends BasicMap<Cell> {
    position: Location;
    previous?: Location;
}

const commands: string[][] = [];
const GAME_MAP: GameMap = { ...MapEngine.newMap(), position: { x: 0, y: 0 } };
function printGameMap() {
    console.log(`================= MAP =================`);
    MapEngine.printMap(
        GAME_MAP,
        (p) => {
            if (!p) return '.';
            if (p && p.x === GAME_MAP.position.x && p.y === GAME_MAP.position.y) {
                return 'X';
            }
            return p.value.visited ? '#' : '-';
        },
        undefined,
        false,
    );
    console.log(`================= END =================`);
}
function handleCommand(command: string) {
    const updateMap = () => {
        MapEngine.setPointInMap(GAME_MAP, GAME_MAP.position.x, GAME_MAP.position.y, { visited: true });
        printGameMap();
    };
    if (command.startsWith('failure')) {
        GAME_MAP.position.x = GAME_MAP.previous.x;
        GAME_MAP.position.y = GAME_MAP.previous.y;
        updateMap();
    }
    if (command.startsWith('north')) {
        GAME_MAP.previous = { ...GAME_MAP.position };
        GAME_MAP.position.y--;
        updateMap();
    }
    if (command.startsWith('south')) {
        GAME_MAP.previous = { ...GAME_MAP.position };
        GAME_MAP.position.y++;
        updateMap();
    }
    if (command.startsWith('east')) {
        GAME_MAP.previous = { ...GAME_MAP.position };
        GAME_MAP.position.x++;
        updateMap();
    }
    if (command.startsWith('west')) {
        GAME_MAP.previous = { ...GAME_MAP.position };
        GAME_MAP.position.x--;
        updateMap();
    }
}

const rl = readline.createInterface({ input: process.stdin });

rl.on('line', (line) => {
    if (!line.trim()) return;
    handleCommand(line);
    commands.push(`${line}\n`.split(''));
});

rl.on('close', () => {
    console.log(commands);
});

const intCodePath = new URL('../data/day_25.input', import.meta.url);
const INT_CODE = fs
    .readFileSync(intCodePath)
    .toString()
    .split(',')
    .map((x) => parseInt(x));

function runPart1Droid() {
    const program = new ProgramManager(INT_CODE);
    program.writeOutput = (value) => {
        process.stdout.write(String.fromCharCode(value));
    };
    program.getInput = async () => {
        while (!commands.length) await new Promise((res) => setTimeout(res, 50));
        const next = commands[0].shift().charCodeAt(0);
        if (!commands[0].length) {
            commands.shift();
        }
        return next;
    };

    program.executeProgram();
}

runPart1Droid(); // gonna do it manually via stdin and stdout
