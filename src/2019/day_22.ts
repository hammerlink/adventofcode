import { assert } from '@std/assert';
import fs from 'node:fs';

interface Card {
    value: number;
}

function dealNewStack(input: Card[]): Card[] {
    return input.reverse();
}

function cutStack(input: Card[], amount: number): Card[] {
    if (amount === 0) return input;
    return input.splice(amount).concat(input);
}

function dealIncremented(input: Card[], increment: number): Card[] {
    const output: Card[] = [];
    const length = input.length;
    let index = 0;
    while (input.length) {
        output[index] = input.shift();
        index += increment;
        if (index >= length) {
            index = index % length;
        }
    }
    return output;
}

function newDeck(amount = 10007): Card[] {
    return [...Array(amount).keys()].map((i) => ({ value: i }));
}

function applyShuffleLine(deck: Card[], line: string): Card[] {
    if (!line) return deck;
    if (line === 'deal into new stack') return dealNewStack(deck);
    if (line.startsWith('cut')) {
        const amount = parseInt(line.split(' ')[1]);
        return cutStack(deck, amount);
    }
    assert(line.indexOf('increment') > -1, `should be increment :${line}`);
    const increment = parseInt(line.split('increment ')[1]);
    return dealIncremented(deck, increment);
}

function part1(inputPath: URL) {
    const shuffleLines = fs.readFileSync(inputPath).toString().split('\n');
    let deck = newDeck(10007);
    for (let i = 0; i < shuffleLines.length; i++) {
        deck = applyShuffleLine(deck, shuffleLines[i]);
    }

    return deck.findIndex((x) => x.value === 2019);
}

function print(deck: Card[]) {
    console.log(deck.map((x) => x.value).join(','));
}

let example = newDeck(10);
example = dealIncremented(example, 7);
example = dealNewStack(example);
example = dealNewStack(example);
print(example);
example = newDeck(10);
example = cutStack(example, 6);
example = dealIncremented(example, 7);
example = dealNewStack(example);
print(example);
example = newDeck(10);
example = dealIncremented(example, 7);
example = dealIncremented(example, 9);
example = cutStack(example, -2);
print(example);

const inputPath = new URL('../data/day_22.input', import.meta.url);
console.log(part1(inputPath));
