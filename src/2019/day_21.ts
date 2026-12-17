import fs from 'node:fs';
import { ProgramManager } from '../manager/program.manager.ts';
import { assert } from '@std/assert/assert';

const intCodePath = new URL('../data/day_21.input', import.meta.url);
const INT_CODE = fs
    .readFileSync(intCodePath)
    .toString()
    .split(',')
    .map((x) => parseInt(x));

// REGISTERS:
// A,B,C,D = read only sensor register
// 1,2,3,4 respective distance; hole = false, ground = true
//
// T = readwrite temp register
// J = readwrite jump register, jumps on next step

const INSTRUCTIONS: { instruction: string; index: number }[] = [];

function addInstruction(instruction: string) {
    if (!instruction.endsWith('\n')) instruction += '\n';
    INSTRUCTIONS.push({ instruction, index: 0 });
}

const PROGRAM_PART_1 = [
    `NOT B J`, // store has ground to temp
    `NOT C T`,
    `OR T J`,
    `AND D J`, // expect solid ground
    `NOT A T`,
    `OR T J`, // jump if there is a direct hole in front
    `WALK`,
];

async function runSpringDroid(commands: string[]) {
    commands.forEach((i) => addInstruction(i));
    const program = new ProgramManager(INT_CODE);
    program.getInput = async () => {
        if (!INSTRUCTIONS?.length) {
            console.warn(`no instructions left`);
            await new Promise((_res) => console.warn(`no op, pausing program`));
        }
        const { instruction, index } = INSTRUCTIONS[0];
        assert(index < instruction.length, `invalid instruction length: ${instruction} @${index}`);
        const input = instruction.charCodeAt(index);
        INSTRUCTIONS[0].index++;
        if (INSTRUCTIONS[0].index >= instruction.length) {
            const result = INSTRUCTIONS.shift();
            console.log('sent', result.instruction.replace('\n', ''));
        }

        return input;
    };
    program.writeOutput = (value) => {
        if (value < 300) process.stdout.write(String.fromCharCode(value));
        else console.log(value);
    };
    await program.executeProgram();
}

await runSpringDroid(PROGRAM_PART_1).catch((err) => {
    console.log(`err`, err);
    process.exit(1);
});

// new problem, check if you can make the next jump after jumping
// check if you can make an immediate jump after it twice
const PROGRAM_PART_2 = [
    // check first jump
    `NOT B J`,
    `NOT C T`,
    `OR T J`, // J = no ground in b or c
    // has landing spot
    `AND D J`, // J = D & (!B || !C)
    // check next jump, has holes in front & solid ground for immediate jump?
    // IF !E AND !H => no ground to land, do not jump
    `NOT E T`, // T = !E
    `AND H J`,
    // jump if has direct hole
    `NOT A T`,
    `OR T J`, // jump if there is a direct hole in front
    `RUN`,
];
await runSpringDroid(PROGRAM_PART_2).catch((err) => {
    console.log(`err`, err);
    process.exit(1);
});
