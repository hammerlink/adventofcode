# lib/io.s — tiny syscall helpers, no libc
# RISC-V Linux syscalls: a7 = number, a0..a5 = args, ecall, result in a0

    .equ SYS_openat, 56
    .equ SYS_close,  57
    .equ SYS_read,   63
    .equ SYS_write,  64
    .equ SYS_exit,   93
    .equ AT_FDCWD,  -100
    .equ BUF_SIZE,  1 << 20          # 1 MiB is plenty for AoC inputs

    .bss
    .balign 8
    .globl input_buf_len
input_buf_len:  .skip 8
    .globl input_buf
input_buf:      .skip BUF_SIZE
numbuf:         .skip 32

    .text

# read_file(a0 = path) -> a0 = ptr to buffer, a1 = length
    .globl read_file
read_file:
    addi  sp, sp, -16
    sd    s0, 0(sp)
    sd    s1, 8(sp)
    mv    a1, a0                      # path
    li    a0, AT_FDCWD
    li    a2, 0                       # O_RDONLY
    li    a7, SYS_openat
    ecall
    bltz  a0, fail
    mv    s0, a0                      # fd
    li    s1, 0                       # bytes read so far
1:  mv    a0, s0
    la    a1, input_buf
    add   a1, a1, s1
    li    a2, BUF_SIZE
    sub   a2, a2, s1
    li    a7, SYS_read
    ecall
    bltz  a0, fail
    beqz  a0, 2f
    add   s1, s1, a0
    j     1b
2:  mv    a0, s0
    li    a7, SYS_close
    ecall
    # store input_buf_len globally
    la    t0, input_buf_len
    sd    s1, 0(t0)
    la    a0, input_buf
    mv    a1, s1
    ld    s0, 0(sp)
    ld    s1, 8(sp)
    addi  sp, sp, 16
    ret

# print_u64(a0 = value) — prints decimal + newline to stdout
    .globl print_u64
print_u64:
    la    t0, numbuf
    addi  t0, t0, 31
    li    t1, '\n'
    sb    t1, 0(t0)
    li    t2, 10
1:  addi  t0, t0, -1
    remu  t1, a0, t2
    addi  t1, t1, '0'
    sb    t1, 0(t0)
    divu  a0, a0, t2
    bnez  a0, 1b
    la    t1, numbuf
    addi  t1, t1, 32
    sub   a2, t1, t0                  # length
    mv    a1, t0
    li    a0, 1                       # stdout
    li    a7, SYS_write
    ecall
    ret

# exit(a0 = code)
    .globl exit
exit:
    li    a7, SYS_exit
    ecall

fail:
    li    a0, 1
    j     exit

# print_str(a0 = ptr, a1 = len) — write bytes to stdout
    .globl print_str
print_str:
    mv    a2, a1
    mv    a1, a0
    li    a0, 1
    li    a7, SYS_write
    ecall
    ret

    .section .rodata
newline: .byte '\n'

    .text
# print_strln(a0 = ptr, a1 = len) — write bytes + '\n' to stdout
# clobbers a0–a2, a7
    .globl print_strln
print_strln:
    mv    a2, a1          # len
    mv    a1, a0          # ptr
    li    a0, 1           # stdout
    li    a7, SYS_write
    ecall

    li    a0, 1           # a0 now holds the result of the first write → set again
    la    a1, newline
    li    a2, 1
    li    a7, SYS_write
    ecall
    ret
