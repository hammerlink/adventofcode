import { assertEquals } from '@std/assert';
import fs from 'node:fs';

export enum ShuffleType {
    Reverse,
    Cut,
    Increment,
}

export interface ShuffleCommand {
    type: ShuffleType;
    amount?: bigint;
}

const INPUT_PATH = new URL('../data/day_22.input', import.meta.url);
export const SHUFFLE_COMMANDS = fs
    .readFileSync(INPUT_PATH)
    .toString()
    .split('\n')
    .map((x) => parseLine(x))
    .filter((x) => !!x);

function shuffle(deckSize: bigint, iterations: number, index: bigint, commands = SHUFFLE_COMMANDS): bigint {
    for (let i = 0; i < iterations; i++) {
        for (const command of commands) {
            index = applyShuffleIndex(index, command, deckSize);
        }
    }
    return index;
}

function reverseShuffle(
    deckSize: bigint,
    iterations: number,
    index: bigint,
    commands = [...SHUFFLE_COMMANDS].reverse(),
): bigint {
    for (let i = 0; i < iterations; i++) {
        for (const command of commands) {
            index = applyRevShuffleIndex(index, command, deckSize);
        }
    }
    return index;
}

function part1(input: bigint, reverse = false, commands?: ShuffleCommand[]) {
    return reverse ? reverseShuffle(10_007n, 1, input, commands) : shuffle(10_007n, 1, input, commands);
}

function applyShuffleIndex(currentIndex: bigint, shuffleCommand: ShuffleCommand, size: bigint): bigint {
    switch (shuffleCommand.type) {
        case ShuffleType.Reverse:
            return size - 1n - currentIndex;
        case ShuffleType.Cut:
            return (currentIndex + size - shuffleCommand.amount!) % size;
        default:
            return (currentIndex * shuffleCommand.amount!) % size;
    }
}

function applyRevShuffleIndex(currentIndex: bigint, shuffleCommand: ShuffleCommand, size: bigint): bigint {
    switch (shuffleCommand.type) {
        case ShuffleType.Reverse:
            return size - 1n - currentIndex;
        case ShuffleType.Cut:
            return (currentIndex + size + shuffleCommand.amount!) % size;
        default:
            for (let i = 0n; true; i++) {
                const result = i * size + currentIndex;
                if (result % shuffleCommand.amount! === 0n) {
                    return result / shuffleCommand.amount!;
                }
            }
    }
}

function parseLine(line: string): ShuffleCommand | null {
    if (!line) return null;
    if (line === 'deal into new stack') return { type: ShuffleType.Reverse };
    if (line.startsWith('cut')) {
        const amount = BigInt(parseInt(line.split(' ')[1]));
        return { type: ShuffleType.Cut, amount };
    }
    const amount = BigInt(parseInt(line.split('increment ')[1]));
    return { type: ShuffleType.Increment, amount };
}

function shuffleType(input: ShuffleType): string {
    switch (input) {
        case ShuffleType.Reverse:
            return 'Reverse';
        case ShuffleType.Cut:
            return 'Cut';
        default:
            return 'Increment';
    }
}
function commandStr(command: ShuffleCommand): string {
    return `${shuffleType(command.type)}: ${Number(command.amount)}`;
}
// detect where it fails
for (let i = 0; i < SHUFFLE_COMMANDS.length; i++) {
    const slice = SHUFFLE_COMMANDS.slice(0, i + 1);
    const result = part1(2019n, false, slice);
    const reverse = part1(result, true, [...slice].reverse());
    assertEquals(reverse, 2019n, `failure@${i}, ${result}, ${reverse}, ${commandStr(slice.at(-1))}`);
}

assertEquals(6794n, part1(2019n));
assertEquals(2019n, part1(6794n, true));
const DECK_SIZE = 119_315_717_514_047n;
const ITERATIONS = 101_741_582_076_661;
// part 2
console.log(reverseShuffle(DECK_SIZE, ITERATIONS, 2020n));

// current state reverse is possible now, but it is not feasible to solve like this
// it takes about 1 sec for 1_000_000
