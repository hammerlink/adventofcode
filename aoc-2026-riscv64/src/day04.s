# Day 04 — copy with: make new DAY=XX
# Example logic: sums every unsigned integer in the input.

.include "lib/byteset.inc"

# maximally 8 chars per sequence
# pass along address pointer and length
# try each combination, 1 char?



    .text
    .globl _start
_start:
    .option push
    .option norelax          # otherwise ld "relaxes" this la into gp+offset too!
        la gp, __global_pointer$
    .option pop
    # sp -> argc, argv[0], argv[1]
    ld    a0, 16(sp)                  # argv[1] = input path
    call read_file                   # a0 = buf, a1 = len
    call part_1
    call print_u64
done:
    li    a0, 0
    call  exit

part_1:
    addi sp, sp, -16
    sd ra, 0(sp)
    la a0, handle_input_line
    call iter_input_lines
    ld ra, 0(sp)
    addi sp, sp, 16
    ret

    .data
    .balign 8
part_1_total: .dword 0
color_set: .skip 1000
    .text

# a0 = address, a1 = length
handle_input_line:
    addi sp, sp, -64
    sd ra, 0(sp)
    sd s2, 8(sp)
    mv s2, a0   # input addr
    sd s3, 16(sp)
    mv s3, a1   # input length

    UBYTE_SET_RESET color_set
    call print_strln
    mv a0, s2
    mv a1, s3
    la a2, fill_color_set
    call ubyte_iter

    UBYTE_LEN color_set, a0
    call print_u64

    UBYTE_LEN_DATA color_set, a1, a0
    call print_strln
    # get pattern
    # 0 instructions => len_pattern = 1
    # loop options

    ld ra, 0(sp)
    ld s2, 8(sp)
    ld s3, 16(sp)
    addi sp, sp, 64
    ret

# a0 = value, a1 = index
fill_color_set:
    addi sp, sp, -16
    sd ra, 0(sp)

    li t0, 'a'
    blt a0, t0, 1f # do not add ?
    UBYTE_SET_ADD color_set, a0
1:
    ld ra, 0(sp)
    addi sp, sp, 16
    ret

# a0 = callback
iter_input_lines:
    addi sp, sp, -64
    sd ra, 0(sp)
    sd s2, 8(sp) # index
    li s2, 0
    sd s3, 16(sp) # input address
    la s3, input_buf
    sd s4, 24(sp)
    la s4, input_buf_len
    ld s4, 0(s4) # input len
    sd s5, 32(sp)
    mv s5, a0 # callback address
    sd s6, 40(sp)
    li s6, '\n' # constant
    sd s7, 48(sp)
    li s7, 0 # previous start index


1:
    add t0, s3, s2 # address
    lb t1, 0(t0)
    bne t1, s6, 2f
    # handle new line
    add a0, s3, s7 # start of current address
    sub a1, s2, s7 # length
    jalr s5 # call callback
    addi s7, s2, 1 # set start s7 at next index
2:
    addi s2, s2, 1
    bltu s2, s4, 1b

3:
    ld ra, 0(sp)
    ld s2, 8(sp)
    ld s3, 16(sp)
    ld s4, 24(sp)
    ld s5, 32(sp)
    ld s6, 40(sp)
    ld s7, 48(sp)
    addi sp, sp, 64
    ret

