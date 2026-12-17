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

const BOOTSTRAP = [
    `NOT A J`, // jump if there is a direct hole in front
    `NOT B T`, // store has ground to temp
    `OR T J`,
    `NOT C T`,
    `OR T J`,
    `AND D J`, // expect solid ground
    `WALK`,
];

async function runSpringDroid() {
    BOOTSTRAP.forEach((i) => addInstruction(i));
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

runSpringDroid()
    .then((_) => process.exit(0))
    .catch((err) => {
        console.log(`err`, err);
        process.exit(1);
    });
