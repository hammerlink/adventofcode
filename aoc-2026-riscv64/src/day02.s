# Day 02 — copy with: make new DAY=XX
# Example logic: sums every unsigned integer in the input.


  .bss
  .balign 8
ic:  .skip 12 # instruction_counter

    .section .rodata
waypoints: .ascii "roygbv"
    .equ WAYPOINTS_LEN, . - waypoints


    .text
    .globl _start
_start:
    .option push
    .option norelax          # otherwise ld "relaxes" this la into gp+offset too!
        la gp, __global_pointer$
    .option pop
# s0 = total_distance
    li s0, 0
# s1 = waypoint_index
    li s1, 0
# s2 = value char 'a'
    li s2, 'a'
# s3 = instruction_index
    li s3, 0

    ld    a0, 16(sp)                  # argv[1] = input path
    call  read_file                   # a0 = buf, a1 = len
    call execute_instructions
    call part_2
    j done

execute_instructions:
    # store stack pointer
    addi sp, sp, -16
    sd ra, 0(sp)

    # code
1:
    # reload t values, as we called fn
    la t0, input_buf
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

part_2:
    # store stack pointer
    addi sp, sp, -64
    sd ra, 0(sp)

    sd s4, 8(sp)
    li s4, 0 # waypoint_index
    sd s3, 16(sp)
    li s3, 0 # reset index
    sd s2, 24(sp)
    la s2, input_buf

    # code
    # count waypoints into &ic
1:
    add t0, s2, s3
    lb t1, 0(t0) # t1 = value
    li t2, 'a'
    bltu t1, t2, 2f # \n jump to end
    mv a0, t1
    call get_waypoint_index
    mv s4, a0
    addi s3, s3, 1 # index
    # add counter
    la t0, ic
    slli t1, s4, 1
    add t0, t0, t1
    lh t2, 0(t0)
    addi t2, t2, 1
    sh t2, 0(t0)
    j 1b

2:
    li a0, 0
    li a1, 0
    call search_longest_route
    call print_u64
    # search longest route
    # restore sp
    ld ra, 0(sp)
    ld s4, 8(sp)
    ld s3, 16(sp)
    ld s2, 24(sp)
    addi sp, sp, 64
    ret

get_waypoint_index:
    mv t0, a0
    li t1, 0 # waypoint_index
    la t2, waypoints

1:
    add t3, t2, t1
    lb t4, 0(t3)
    beq t4, t0, 2f
    addi t1, t1, 1
    j 1b

2:
    mv a0, t1
    ret

# a0 = current route length
# a1 = current waypoint index
# returns longest route
search_longest_route:
    # store stack pointer
    addi sp, sp, -64
    sd ra, 0(sp)
    sd s1, 8(sp)
    li s1, 0 # s1 = longest route
    sd s2, 16(sp)
    mv s2, a0 # s2 = current length
    sd s3, 24(sp)
    mv s3, a1 # s3 = current waypoint index
    sd s4, 32(sp)
    li s4, 0 # s4 = current count
    sd s5, 40(sp)
    la t0, ic
    slli s5, s3, 1
    add s5, s5, t0 # instruction_counter address
    sd s6, 48(sp)
    mv s6, s3 # iterate index, start on current index
    sd s7, 56(sp)
    li s7, 0

    # add count_self_jump to current distance
    lh s4, 0(s5)
    mv a0, s4
    call count_self_jump
    add s2, s2, a0
    li t1, 0
    sh t1, 0(s5) # empty current length to prevent reusing in recursion
    mv s7, s2


    # iterate all options, where count > 0, restore count state afterwards
1: # start of loop
    addi s6, s6, 1
    li t0, WAYPOINTS_LEN
    bltu s6, t0, 2f
    li s6, 0 # >= 6, reset to 0
2:
    beq s6, s3, 3f # back to original, break
    la t0, ic
    slli t1, s6, 1
    add t0, t0, t1
    lh t1, 0(t0) # load counter for index
    beqz t1, 1b # skip if 0
    sub t0, s6, s3
    bgez t0, 4f
    li t1, WAYPOINTS_LEN
    add t0, t0, t1 # add length if < 0
4:
    mv t2, s2
    add t2, t2, t0
    mv a0, t2
    mv a1, s6
    call search_longest_route
    bltu a0, s7, 1b
    mv s7, a0 # override when higher
    j 1b

3: # break out loop

    # restore current index length
    sh s4, 0(s5)

    # restore sp
    ld ra, 0(sp)
    ld s1, 8(sp)
    ld s2, 16(sp)
    ld s3, 24(sp)
    ld s4, 32(sp)
    ld s5, 40(sp)
    ld s6, 48(sp)
    mv a0, s7 # return
    ld s7, 56(sp)
    addi sp, sp, 64
    ret

# the longest route is jumping to yourself
# calculate the distance for that
# receives the ic counter directly
count_self_jump:
    li t1, 0 # no self jumps = 0 length
    li t2, 2
    bltu a0, t2, 1f # < 2, return
    addi t3, a0, -1
    li t2, WAYPOINTS_LEN
    mul t1, t3, t2

1:
    mv a0, t1
    ret

# part2 = rearrange instructions to get maximum distance
# loop furthest chars each time?
# no, it is an optimalization problem
# check for identical chars

done:
    mv a0, s0
    call print_u64 # print total_distance part 1
    li    a0, 0
    call  exit


