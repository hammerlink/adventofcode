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
    li a2, 0
    # call search_longest_route
    # call print_u64

    # print total

    # brute force it
    call brute_force
    call print_u64

    # restore sp
    ld ra, 0(sp)
    ld s4, 8(sp)
    ld s3, 16(sp)
    ld s2, 24(sp)
    addi sp, sp, 64
    ret


# searches next waypoint index that has remaining count
# a0 = current index
# returns -1 if none was found
find_next_waypoint_index:
    la t0, ic
    li t5, -1 # return value
    li t3, 6 # index
    li t4, WAYPOINTS_LEN
1:
    add t2, a0, t3
    bltu t2, t4, 3f
    sub t2, t2, t4 # t2 is waypoint index here
3:
    slli t1, t2, 1
    add t6, t0, t1
    lh t1, 0(t6) # load counter
    beqz t1, 2f
    mv t5, t2 # set next waypoint
    j 4f
2:
    # index--
    addi t3, t3, -1
    bgtz t3, 1b

4:
    bltu t5, t4, 5f
    bltz t5, 5f
    sub t5, t5, t4
5:
    mv a0, t5
    ret

# a0 = waypoint index 1
# a1 = waypoint index 2
# returns distance
get_waypoint_distance:
    sub t0, a0, a1
    bgtz t0, 1f
    li t1, WAYPOINTS_LEN
    add t0, t0, t1 # add length if < 0
1:
    mv a0, t0
    ret

# returns value index where we can reset on, -1 if there is none
# a0 = value index
find_reset_index:
    li t0, WAYPOINTS_LEN
    mv t1, a0 # index
    li t2, -1 # output
    beqz a0, 2f # start cannot reset
    la t3, waypoint_completed
1:
    add t4, t1, t3
    lb t4, 0(t4)
    bgeu t4, t0, 3f
    mv t2, t1 # incomplete value index
    j 2f
3:
    addi t1, t1, -1
    bgtz t1, 1b

2:
    mv a0, t2
    ret

# a0 = index
# a1 = score
try_store_best:
    la t0, best_scores
    slli t2, a0, 1
    add t0, t0, t2
    lh t1, 0(t0)
    bltu a1, t1, 1f
    sh a1, 0(t0)
1:
    ret
# a0 = index
print_best:
    # store stack pointer
    addi sp, sp, -16
    sd ra, 0(sp)

    la t0, best_scores
    slli t2, a0, 1
    add t0, t0, t2
    lh a0, 0(t0)
    call print_u64

    # restore sp
    ld ra, 0(sp)
    addi sp, sp, 16
    ret

# a0 = waypoint index, instruction_counter
# a1 = value
addi_waypoint_index:
    la t0, ic
    slli t1, a0, 1
    add t1, t1, t0
    lb t0, 0(t1)
    add t0, t0, a1
    sb t0, 0(t1)
    ret

# a0 = value index
# a1 = value
addi_waypoint_completed:
    la t0, waypoint_completed
    add t1, a0, t0
    lb t0, 0(t1)
    add t0, t0, a1
    sb t0, 0(t1)
    ret

# a0 = value index
# a1 = value
li_waypoint_completed:
    la t0, waypoint_completed
    add t1, a0, t0
    sb a1, 0(t1)
    ret

# a0 = value index
# a1 = waypoint index
set_waypoint_value:
    la t0, waypoint_values
    add t0, t0, a0
    sb a1, 0(t0)
    ret

# a0 = value index
restore_ic:
    # store stack pointer
    addi sp, sp, -16
    sd ra, 0(sp)
    la t0, waypoint_values
    add t0, t0, a0
    lb t1, 0(t0)
    li t2, -1
    sb t2, 0(t0) # set to -1
    mv a0, t1
    li a1, 1
    call addi_waypoint_index
    # restore sp
    ld ra, 0(sp)
    addi sp, sp, 16
    ret

# TODO: get prev value


# TODO: add can improve fn, check if current score is better than half of best

brute_force:
    # store stack pointer
    addi sp, sp, -64
    sd ra, 0(sp)
    sd s1, 8(sp) # current score
    li s1, 0
    sd s2, 16(sp) # current waypoint index
    li s2, 0
    sd s3, 24(sp) # next waypoint index
    li s3, 0
    sd s4, 32(sp) # value index
    li s4, 0
    sd s5, 40(sp) # current distance
    li s5, 0
    sd s6, 48(sp) # target reset value index
    li s6, 0

1:
    mv a0, s2
    call find_next_waypoint_index
    mv s3, a0
    li t0, -1
    bne t0, s3, 2f # no more waypoints, reset mode
    addi s4, s4, -1 # index is one too far
    mv a0, s4
    call print_best
    mv a0, s4
    call find_reset_index
    li t0, -1
    beq t0, a0, 3f # END
    mv s6, a0
11: # back to next
    mv a0, s4
    call restore_ic
# FIXME: way point completed is fckd
# we must store if there were any options left there?
    # restore the counter value
    beq s6, s4, 1b
    mv a0, s4
    li a1, 0
    # reset completed value when returning backwards
    call li_waypoint_completed
    addi s4, s4, -1
    bne s4, s6, 11b
    j 1b
    # reset complete

2:
    mv a0, s3
    mv a1, s2
    call get_waypoint_distance
    mv s5, a0 # current distance
    add s1, s1, s5 # total distance
    mv a1, s1
    mv a0, s4
    call try_store_best
    mv a0, s4
    mv a1, s3
    call set_waypoint_value
    mv a0, s3
    li a1, -1
    call addi_waypoint_index
    mv a0, s4
    li a1, 1
    call addi_waypoint_completed

    addi s4, s4, 1 # value index++
    mv s2, s3 # store value from find_next_waypoint_index
    j 1b


3:
    # restore sp
    ld ra, 0(sp)
    lh s1, 8(sp)
    lh s2, 16(sp)
    lh s3, 24(sp)
    lh s4, 32(sp)
    lh s5, 40(sp)
    lh s6, 48(sp)
    addi sp, sp, 64
    mv a0, s1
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
# a2 = depth
# returns longest route
search_longest_route:
    # store stack pointer
    addi sp, sp, -64
    sd ra, 0(sp)
    sd s1, 8(sp)
    mv s1, a2 # s1 = current depth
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

    beqz s1, 1f # skip first usage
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
    addi a2, s1, 1
    call search_longest_route
    bltu a0, s7, 1b
    mv s7, a0 # override when higher
    # call print_u64
    # mv a0, s1
    # call print_u64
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
    call part_2
    li    a0, 0
    call  exit



  .bss
  .balign 8
best_scores:  .skip 4096 # best scores per total_index, best_scores
  .bss
  .balign 8
waypoint_values:  .skip 1003 # waypoint_index on total_index, waypoint_value
  .bss
  .balign 8
waypoint_completed:  .skip 1003 # waypoint_index on total_index, waypoint_completed (count 6 is done)
