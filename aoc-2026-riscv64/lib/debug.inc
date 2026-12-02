# lib/debug.inc — include with:  .include "lib/debug.inc"
# DBG "some text"  prints the text + newline to stderr.
# Preserves every register, so you can drop it anywhere.

    .macro DBG msg
    addi  sp, sp, -32
    sd    a0, 0(sp)
    sd    a1, 8(sp)
    sd    a2, 16(sp)
    sd    a7, 24(sp)
    .pushsection .rodata
.Ldbg_start\@:
    .ascii "\msg"
    .byte 10
.equ .Ldbg_len\@, . - .Ldbg_start\@
    .popsection
    li    a0, 2                         # stderr
    la    a1, .Ldbg_start\@
    li    a2, .Ldbg_len\@
    li    a7, 64                        # write
    ecall
    ld    a7, 24(sp)
    ld    a2, 16(sp)
    ld    a1, 8(sp)
    ld    a0, 0(sp)
    addi  sp, sp, 32
    .endm
