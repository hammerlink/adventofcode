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

// To use with f(x) =  a * x + b
type FnParams = { a: bigint; b: bigint };

function getFnParams(command: ShuffleCommand): FnParams {
    switch (command.type) {
        case ShuffleType.Reverse:
            return { a: -1n, b: -1n };
        case ShuffleType.Cut:
            return { a: 1n, b: -command.amount! };
        case ShuffleType.Increment:
            return { a: command.amount!, b: 0n };
    }
}

function mergeFnParams(previous: FnParams, current: FnParams): FnParams {
    return { a: current.a * previous.a, b: current.b + previous.b * current.a };
}

function modFnParams({ a, b }: FnParams, size: bigint): FnParams {
    return { a: a % size, b: b % size };
}

function parseSequence(commands: ShuffleCommand[]): FnParams {
    let current = getFnParams(commands[0]);
    for (let i = 1; i < commands.length; i++) {
        current = mergeFnParams(current, getFnParams(commands[i]));
    }
    return current;
}

function getResult(input: bigint, size: bigint, { a, b }: FnParams) {
    return (((a * input + b) % size) + size) % size;
}

const mod = (x: bigint, m: bigint) => ((x % m) + m) % m;
function repeatSequenceParams(input: FnParams, size: bigint, repetitions: bigint): FnParams {
    let result: FnParams = { a: 1n, b: 0n }; // identity: applied 0 times
    let base: FnParams = { a: mod(input.a, size), b: mod(input.b, size) }; // f^(2^k)
    let n = repetitions;
    while (n > 0n) {
        if (n & 1n) result = modFnParams(mergeFnParams(result, base), size);
        base = modFnParams(mergeFnParams(base, base), size);
        n >>= 1n;
    }
    return result;
}
/**
 * Finds the modular inverse of value: the number z with
 * value · z ≡ 1 (mod modulus).
 * Uses the extended Euclidean algorithm.
 */
function modInverse(value: bigint, modulus: bigint): bigint {
    // Every row keeps this promise:
    //   remainder ≡ coefficient · value   (mod modulus)
    // Two rows that are trivially true to start with:
    //   modulus ≡ 0 · value   and   value ≡ 1 · value
    let previousRemainder = modulus;
    let previousCoefficient = 0n;
    let remainder = ((value % modulus) + modulus) % modulus; // value moved onto the clock
    let coefficient = 1n;

    // Euclid's gcd algorithm: keep replacing the bigger remainder
    // by what is left over after dividing, until nothing is left.
    while (remainder !== 0n) {
        // How many times the current remainder fits into the previous one.
        // Plain integer division is correct HERE: no mod is involved.
        const quotient = previousRemainder / remainder;

        // Next row = previous row − quotient × current row.
        // Doing the same to both columns keeps the promise true.
        const nextRemainder = previousRemainder - quotient * remainder;
        const nextCoefficient = previousCoefficient - quotient * coefficient;

        previousRemainder = remainder;
        previousCoefficient = coefficient;
        remainder = nextRemainder;
        coefficient = nextCoefficient;
    }

    // The last non-zero remainder is gcd(value, modulus).
    // If it isn't 1, two positions collide and nothing can undo the step.
    const greatestCommonDivisor = previousRemainder;
    if (greatestCommonDivisor !== 1n) {
        throw new Error('no inverse: value and modulus share a factor');
    }

    // Now 1 ≡ previousCoefficient · value, so that coefficient is the inverse.
    // It can be negative, so move it back onto the clock (0 … modulus − 1).
    return ((previousCoefficient % modulus) + modulus) % modulus;
}
function shuffleWithParams(index: bigint, size: bigint, iterations: number, baseParams: FnParams) {
    const params = repeatSequenceParams(baseParams, size, BigInt(iterations));
    if (iterations == 66) {
        assertEquals(params.a, 6016n); // 7538
    }
    console.log(params);
    return getResult(index, size, params);
}

const COMMAND_PARAMS = parseSequence(SHUFFLE_COMMANDS);
const DECK_SIZE = 119_315_717_514_047n;
const ITERATIONS = 101_741_582_076_661;
function reverseCalculate(endIndex: bigint, repetitions: number, size: bigint) {
    const { a, b } = repeatSequenceParams(COMMAND_PARAMS, size, BigInt(repetitions));
    // f(x) = a·x + b   =>   x = a^-1 · (f(x) − b)   (mod size)
    const shifted = mod(endIndex - b, size);
    return mod(shifted * modInverse(a, size), size);
}

// part 1
assertEquals(6794n, shuffleWithParams(2019n, 10_007n, 1, COMMAND_PARAMS));
// Validate part 2
assertEquals(2019n, reverseCalculate(6794n, 1, 10_007n));
assertEquals(5344n, shuffle(10_007n, 66, 2019n));
assertEquals(5344n, shuffleWithParams(2019n, 10_007n, 66, COMMAND_PARAMS));

// Part 2
console.log(reverseCalculate(2020n, ITERATIONS, DECK_SIZE));
