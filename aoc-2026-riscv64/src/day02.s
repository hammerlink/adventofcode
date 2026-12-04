# Day 02 — copy with: make new DAY=XX
# Example logic: sums every unsigned integer in the input.

    .section .rodata
waypoints: .ascii "roygbv"
    .equ WAYPOINTS_LEN, . - waypoints


    .text
    .globl _start
_start:
# s0 = total_distance
    li s0, 0
# s1 = waypoint_index
    li s1, 0
# s2 = value char 'a'
    li s2, 'a'
# s3 = instruction_index
    li s3, 0

    call read_instructions
    call execute_instructions
    j done

read_instructions:
    ld    a0, 16(sp)                  # argv[1] = input path
    # store stack pointer
    addi sp, sp, -16
    sd ra, 0(sp)

    call  read_file                   # a0 = buf, a1 = len
    mv t0, a0
    mv t1, a1 # length
    li t2, 0 # index
    la t6, instructions
1:
    add t3, t0, t2
    lb t4, 0(t3)
    bltu t4, s2, 2f # '\n' jump to end, label 2 forward
    # t4 = next value
    # store value
    add t3, t6, t2
    sb t4, 0(t3)
    add t2, t2, 1
    j 1b
2:
    # restore sp
    ld ra, 0(sp)
    addi sp, sp, 16
    ret

execute_instructions:
    # store stack pointer
    addi sp, sp, -16
    sd ra, 0(sp)

    # code
1:
    # reload t values, as we called fn
    la t0, instructions
    add t0, t0, s3
    lb t1, 0(t0)
    bltu t1, s2, 2f # \n jump to end
    mv a0, t1
    call add_distance
    addi s3, s3, 1
    j 1b

2:
    # restore sp
    ld ra, 0(sp)
    addi sp, sp, 16
    ret


add_distance:
# s0 = total_distance
# s1 = waypoint_index
    la t0, waypoints
    mv t1, a0
    li t3, WAYPOINTS_LEN
0:
    addi s0, s0, 1
    addi s1, s1, 1
    bltu s1, t3, 1f # jump to 1 if smaller
    li s1, 0 # reset index to 0
1:
    add t4, t0, s1
    lb t2, 0(t4)
    beq t2, t1, 2f
    j 0b
2:
    ret


done:
    mv a0, s0
    call print_u64 # print total_distance part 1
    li    a0, 0
    call  exit

  .bss
  .balign 8
instructions:  .skip 4096

