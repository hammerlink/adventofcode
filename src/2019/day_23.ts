// deno-lint-ignore-file require-await
import fs from 'node:fs';
import { ProgramManager } from '../manager/program.manager.ts';
import { assert, assertEquals } from '@std/assert';

const intCodePath = new URL('../data/day_23.input', import.meta.url);
const INT_CODE = fs
    .readFileSync(intCodePath)
    .toString()
    .split(',')
    .map((x) => parseInt(x));

type Packet = { from: number; to: number; x: number; y: number };
let part1Cb: (value: number) => void;
const part1$ = new Promise((res) => (part1Cb = res));

const NETWORK: NIC[] = [];
class NIC {
    networkAddress: number;
    hasSentNetworkAddress = false;
    program: ProgramManager;
    inputBuffer: number[] = [];
    outputBuffer: number[] = [];
    // public inputResolve$?: (value: unknown) => void;

    constructor(networkAddress: number) {
        this.networkAddress = networkAddress;
        this.program = new ProgramManager(INT_CODE);
        this.program.getInput = async (): Promise<number> => {
            if (!this.hasSentNetworkAddress) {
                this.hasSentNetworkAddress = true;
                return this.networkAddress;
            }
            if (this.inputBuffer.length) {
                const value = this.inputBuffer.shift();
                this.log(`input ${value}`);
                return value;
            }
            return -1; // no input buffer
        };
        this.program.writeOutput = (value) => {
            this.outputBuffer.push(value);
            this.handleOutputPackets();
        };
        this.program.executeProgram();
    }

    handleOutputPackets() {
        if (this.outputBuffer.length < 3) return;
        const packetList = this.outputBuffer.splice(0, 3);
        const packet: Packet = {
            from: this.networkAddress,
            to: packetList[0],
            x: packetList[1],
            y: packetList[2],
        };
        this.log(`sending ${JSON.stringify(packet)}`);
        if (packet.to === 255) {
            console.log(JSON.stringify(packet));
            return part1Cb?.(packet.y);
        }
        const target = NETWORK[packet.to];
        target.receivePacket(packet);
    }

    receivePacket(packet: Packet) {
        assertEquals(packet.to, this.networkAddress, `uncorrect network address in package`);
        this.inputBuffer.push(packet.x);
        this.inputBuffer.push(packet.y);
    }

    log(message: string) {
        console.log(`[${this.networkAddress}]: ${message}`);
    }
    warn(message: string) {
        console.warn(`[${this.networkAddress}]: ${message}`);
    }
}
// Fill network
Array.from({ length: 50 }).forEach((_, i) => NETWORK.push(new NIC(i)));
console.log(await part1$);
process.exit(0);
// 71153, too high
