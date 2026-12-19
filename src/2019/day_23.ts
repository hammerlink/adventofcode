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

let currentNatPacket: Packet | undefined;
let previousSent: Packet | undefined;
let isNatActive = false;
function sendNatPacket(packet: Packet) {
    currentNatPacket = packet;
    if (!isNatActive) sendOnIdle();
}
function isNetworkIdle() {
    for (const nic of NETWORK) {
        if (!nic.isIdle()) return false;
    }
    return true;
}
async function sendOnIdle() {
    isNatActive = true;
    // await all idle
    while (!isNetworkIdle()) {
        console.log('awaiting idle network');
        await new Promise((res) => setTimeout(res, 1));
        console.log('re checking idle network');
    }
    console.log(`NAT sending 0 ${currentNatPacket}`);
    currentNatPacket.to = 0;
    if (previousSent?.y === currentNatPacket.y) {
        console.log('part 2', currentNatPacket.y);
        process.exit(0);
    }
    previousSent = currentNatPacket;

    NETWORK[0].receivePacket(currentNatPacket);
    currentNatPacket = undefined;
    isNatActive = false;
}

class NIC {
    networkAddress: number;
    hasSentNetworkAddress = false;
    program: ProgramManager;
    inputBuffer: number[] = [];
    outputBuffer: number[] = [];
    isProcessing = false;
    inputCb?: (value: undefined) => void;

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
                if (!this.inputBuffer.length) this.isProcessing = true;
                // this.log(`input ${value}`);
                return value;
            }
            await new Promise((res) => setTimeout(res, 10));
            if (this.isProcessing || this.outputBuffer.length) {
                this.isProcessing = false;
            }
            return -1; // no input buffer
        };
        this.program.writeOutput = (value) => {
            this.outputBuffer.push(value);
            this.handleOutputPackets();
        };
        this.program.executeProgram();
    }

    isIdle() {
        return !this.outputBuffer.length && !this.inputBuffer.length && !this.isProcessing;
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
            sendNatPacket(packet);
            return part1Cb?.(packet.y);
        }
        assert(!!NETWORK[packet.to], `couldn't find target for ${packet}`);
        NETWORK[packet.to].receivePacket(packet);
    }

    receivePacket(packet: Packet) {
        assertEquals(packet.to, this.networkAddress, `uncorrect network address in package`);
        this.inputBuffer.push(packet.x);
        this.inputBuffer.push(packet.y);
        this.inputCb?.(undefined);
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
// 71153, too high
