# RISC-V 64 (RV64IM) Cheat Sheet

All integer registers are 64 bits. `imm` = 12-bit signed immediate (-2048..2047) unless noted.
`W` suffix = operate on the low 32 bits, then sign-extend the result to 64 bits.

## Registers

| Name            | Reg     | Use                                  | Saved by |
| --------------- | ------- | ------------------------------------ | -------- |
| `zero`          | x0      | always 0, writes ignored             | —        |
| `ra`            | x1      | return address                       | caller   |
| `sp`            | x2      | stack pointer (keep 16-byte aligned) | callee   |
| `gp`            | x3      | global pointer (leave alone)         | —        |
| `tp`            | x4      | thread pointer (leave alone)         | —        |
| `t0`–`t2`       | x5–x7   | temporaries                          | caller   |
| `s0`/`fp`, `s1` | x8–x9   | saved registers                      | callee   |
| `a0`–`a1`       | x10–x11 | arguments / return values            | caller   |
| `a2`–`a7`       | x12–x17 | arguments (`a7` = syscall number)    | caller   |
| `s2`–`s11`      | x18–x27 | saved registers                      | callee   |
| `t3`–`t6`       | x28–x31 | temporaries                          | caller   |

## Arithmetic & logic

| Instruction                      | Meaning                                                 |
| -------------------------------- | ------------------------------------------------------- |
| `add rd, rs1, rs2`               | rd = rs1 + rs2                                          |
| `sub rd, rs1, rs2`               | rd = rs1 - rs2                                          |
| `addi rd, rs1, imm`              | rd = rs1 + imm (there is no `subi`: use a negative imm) |
| `and / or / xor rd, rs1, rs2`    | bitwise                                                 |
| `andi / ori / xori rd, rs1, imm` | bitwise with immediate                                  |
| `addw / subw rd, rs1, rs2`       | 32-bit add/sub, sign-extended                           |
| `addiw rd, rs1, imm`             | 32-bit add immediate, sign-extended                     |
| `lui rd, imm20`                  | rd = imm20 << 12 (sign-extended)                        |
| `auipc rd, imm20`                | rd = pc + (imm20 << 12)                                 |

## Shifts

| Instruction                                   | Meaning                                  |
| --------------------------------------------- | ---------------------------------------- |
| `sll rd, rs1, rs2`                            | shift left logical (by rs2 & 63)         |
| `srl rd, rs1, rs2`                            | shift right logical (fills with 0)       |
| `sra rd, rs1, rs2`                            | shift right arithmetic (copies sign bit) |
| `slli / srli / srai rd, rs1, shamt`           | immediate shift, shamt 0..63             |
| `sllw / srlw / sraw`, `slliw / srliw / sraiw` | 32-bit versions, shamt 0..31             |

## Compare

| Instruction                 | Meaning                           |
| --------------------------- | --------------------------------- |
| `slt rd, rs1, rs2`          | rd = (rs1 < rs2) signed ? 1 : 0   |
| `sltu rd, rs1, rs2`         | rd = (rs1 < rs2) unsigned ? 1 : 0 |
| `slti / sltiu rd, rs1, imm` | same, with immediate              |

## Multiply / divide (M extension)

| Instruction                      | Meaning                           |
| -------------------------------- | --------------------------------- |
| `mul rd, rs1, rs2`               | low 64 bits of rs1 × rs2          |
| `mulh rd, rs1, rs2`              | high 64 bits, signed × signed     |
| `mulhu rd, rs1, rs2`             | high 64 bits, unsigned × unsigned |
| `mulhsu rd, rs1, rs2`            | high 64 bits, signed × unsigned   |
| `div / divu rd, rs1, rs2`        | quotient (signed / unsigned)      |
| `rem / remu rd, rs1, rs2`        | remainder (signed / unsigned)     |
| `mulw, divw, divuw, remw, remuw` | 32-bit versions                   |

Division by zero does **not** trap: `div` gives -1, `divu` gives all ones, `rem` gives the dividend.

## Loads & stores

Address is always `offset(register)`, offset = 12-bit signed.

| Load               | Size    | Extension | Store              |
| ------------------ | ------- | --------- | ------------------ |
| `ld rd, off(rs1)`  | 8 bytes | —         | `sd rs2, off(rs1)` |
| `lw rd, off(rs1)`  | 4 bytes | sign      | `sw rs2, off(rs1)` |
| `lwu rd, off(rs1)` | 4 bytes | zero      |                    |
| `lh rd, off(rs1)`  | 2 bytes | sign      | `sh rs2, off(rs1)` |
| `lhu rd, off(rs1)` | 2 bytes | zero      |                    |
| `lb rd, off(rs1)`  | 1 byte  | sign      | `sb rs2, off(rs1)` |
| `lbu rd, off(rs1)` | 1 byte  | zero      |                    |

## Branches (±4 KiB range)

| Instruction            | Jump if               |
| ---------------------- | --------------------- |
| `beq rs1, rs2, label`  | rs1 == rs2            |
| `bne rs1, rs2, label`  | rs1 != rs2            |
| `blt rs1, rs2, label`  | rs1 < rs2 (signed)    |
| `bge rs1, rs2, label`  | rs1 >= rs2 (signed)   |
| `bltu rs1, rs2, label` | rs1 < rs2 (unsigned)  |
| `bgeu rs1, rs2, label` | rs1 >= rs2 (unsigned) |

## Jumps

| Instruction         | Meaning                             |
| ------------------- | ----------------------------------- |
| `jal rd, label`     | rd = pc + 4; jump to label (±1 MiB) |
| `jalr rd, off(rs1)` | rd = pc + 4; jump to rs1 + off      |

## Pseudoinstructions (the assembler expands these)

| Pseudo                                | Expands to / meaning                        |
| ------------------------------------- | ------------------------------------------- |
| `li rd, value`                        | load any 64-bit constant                    |
| `la rd, label`                        | load address of label                       |
| `mv rd, rs`                           | `addi rd, rs, 0`                            |
| `not rd, rs`                          | `xori rd, rs, -1`                           |
| `neg rd, rs`                          | `sub rd, zero, rs`                          |
| `negw rd, rs`                         | `subw rd, zero, rs`                         |
| `sext.w rd, rs`                       | `addiw rd, rs, 0` (sign-extend low 32 bits) |
| `seqz rd, rs`                         | rd = (rs == 0)                              |
| `snez rd, rs`                         | rd = (rs != 0)                              |
| `sltz / sgtz rd, rs`                  | rd = (rs < 0) / (rs > 0)                    |
| `beqz / bnez rs, label`               | branch if rs == 0 / != 0                    |
| `bltz / bgez / blez / bgtz rs, label` | compare with zero (signed)                  |
| `bgt / ble rs1, rs2, label`           | operands swapped `blt` / `bge`              |
| `bgtu / bleu rs1, rs2, label`         | unsigned versions                           |
| `j label`                             | `jal zero, label`                           |
| `jr rs`                               | `jalr zero, 0(rs)`                          |
| `call label`                          | jump to function, ra = return address       |
| `ret`                                 | `jalr zero, 0(ra)`                          |
| `nop`                                 | `addi zero, zero, 0`                        |

## Linux syscalls (riscv64)

Number in `a7`, arguments in `a0`–`a5`, then `ecall`. Result in `a0` (negative = error).

| Syscall  | `a7` | Arguments                                                      |
| -------- | ---- | -------------------------------------------------------------- |
| `openat` | 56   | a0 = dirfd (-100 = cwd), a1 = path, a2 = flags (0 = read-only) |
| `close`  | 57   | a0 = fd                                                        |
| `read`   | 63   | a0 = fd, a1 = buffer, a2 = max bytes                           |
| `write`  | 64   | a0 = fd (1 = stdout), a1 = buffer, a2 = length                 |
| `exit`   | 93   | a0 = exit code                                                 |

## Assembler directives

| Directive                               | Meaning                             |
| --------------------------------------- | ----------------------------------- |
| `.text`                                 | code section (read-only)            |
| `.data`                                 | initialized writable data           |
| `.bss`                                  | zero-initialized writable data      |
| `.globl name`                           | make a label visible to other files |
| `.equ NAME, value`                      | named constant                      |
| `.balign n`                             | align to n bytes                    |
| `.skip n`                               | reserve n bytes                     |
| `.byte / .half / .word / .dword v, ...` | 1 / 2 / 4 / 8-byte values           |
| `.ascii "s"` / `.asciz "s"`             | string without / with trailing 0    |

## Common patterns

```asm
# function prologue / epilogue
    addi  sp, sp, -16
    sd    ra, 0(sp)
    sd    s0, 8(sp)
    # ...
    ld    s0, 8(sp)
    ld    ra, 0(sp)
    addi  sp, sp, 16
    ret

# arr[i], 8-byte elements
    la    t0, arr
    slli  t1, s1, 3
    add   t1, t0, t1
    ld    a0, 0(t1)

# grid[row][col], 1-byte cells, width W
    li    t0, W
    mul   t1, s1, t0        # row * W
    add   t1, t1, s2        # + col
    la    t2, grid
    add   t1, t1, t2
    lbu   a0, 0(t1)

# absolute value
    srai  t0, a0, 63
    xor   a0, a0, t0
    sub   a0, a0, t0

# loop i = 0 .. n-1
    li    s1, 0
1:  bge   s1, s2, 2f
    # body
    addi  s1, s1, 1
    j     1b
2:
```

`1:` / `1b` / `1f` are local numeric labels: `1b` = nearest `1:` backwards, `1f` = forwards.
