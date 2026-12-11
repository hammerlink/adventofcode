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
    li s3, 0 # reset index, also total counter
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
    # brute force it
    mv a0, s3
    li a1, 0
    li a2, 0
    li a3, 0
    call search_all_routes
    call print_u64

    # restore sp
    ld ra, 0(sp)
    ld s4, 8(sp)
    ld s3, 16(sp)
    ld s2, 24(sp)
    addi sp, sp, 64
    ret



# a0 = waypoint index, instruction_counter
# a1 = value
addi_ic:
    la t0, ic
    slli t1, a0, 1
    add t1, t1, t0
    lb t0, 0(t1)
    add t0, t0, a1
    sb t0, 0(t1)
    ret
# a0 = waypoint index
# returns waypoint instruction_counter
get_waypoint_ic_count:
    la t0, ic
    slli t1, a0, 1
    add t0, t0, t1
    lh a1, 0(t0)
    mv a0, a1
    ret

# a0 = instruction index
# a1 = current length
# returns 1 if it can continue, 0 if it the path is not good
# good path: current length >= (best length / 2)
check_length:
    la t0, best_scores
    slli t2, a0, 1
    add t0, t0, t2 # t0 = address best score
    lh t1, 0(t0) # t1 = best score
    bltu t1, a1, 2f # new best store -> 2
    bge a1, t1, 21f # must be atleast equal
11:
    li a0, 0
    ret
2:
    sh a1, 0(t0)
21:
    li a0, 1
    ret


# iterate over all instruction indices, 0 -> total counter
# i = 0; i < waypoint_len; i++
# waypoint_index = previous_wp_index + waypoint_len - i;
# waypoint_index = waypoint_index >= waypoint_len ? waypoint_index - waypoint_len : waypoint_index
# skip if current_length < best_length[instruction_index]
# current_length += distance previous waypoint & current
#
# a0 = total counter
# a1 = current path length
# a2 = instruction_index
# a3 = previous_wp_index
# returns longest route
search_all_routes:
    bltu a2, a0, 0f # is end instruction?
    mv a0, a1 # return current length
    ret
0:
    # store stack pointer
    addi sp, sp, -80
    sd ra, 0(sp)
    sd s1, 8(sp) # instruction index
    mv s1, a2
    sd s2, 16(sp) # total instructions
    mv s2, a0
    sd s3, 24(sp) # current path length
    mv s3, a1
    sd s4, 32(sp) # loop index
    li s4, 0
    sd s5, 40(sp) # previous_wp_index
    mv s5, a3
    sd s6, 48(sp) # current_wp_index
    li s6, 0
    sd s7, 56(sp) # best length
    li s7, 0
    sd s8, 64(sp) # new current length
    li s8, 0

1:
    # get current_wp_index
    sub s6, s5, s4 # - i
    bgez s6, 2f
    addi s6, s6, WAYPOINTS_LEN # current_wp_index
2:
    # get ic counter
    mv a0, s6
    call get_waypoint_ic_count
    # if ic counter = 0, continue
    beqz a0, 21f

    # calculate distance
    li t0, WAYPOINTS_LEN
    sub t1, t0, s4 # t1 = total - index
    add s8, t1, s3 # current total length

    mv a0, s1
    mv a1, s8
    call check_length
    beqz a0, 21f # 0 is continue

    mv a0, s6
    li a1, -1
    call addi_ic # ic--

    mv a0, s2
    mv a1, s8
    addi a2, s1, 1
    mv a3, s6
    call search_all_routes

    # store better route
    bltu a0, s7, 20f
    mv s7, a0

20:
    mv a0, s6
    li a1, 1
    call addi_ic # ic++
21:
    addi s4, s4, 1
    li t1, WAYPOINTS_LEN
    bltu s4, t1, 1b # end of loop
4:
    mv a0, s7
    # restore sp
    ld ra, 0(sp)
    ld s1, 8(sp)
    ld s2, 16(sp)
    ld s3, 24(sp)
    ld s4, 32(sp)
    ld s5, 40(sp)
    ld s6, 48(sp)
    ld s7, 56(sp)
    ld s8, 64(sp)
    addi sp, sp, 80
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

done:
    mv a0, s0
    call print_u64 # print total_distance part 1
    call part_2
    li    a0, 0
    call  exit



  .bss
  .balign 8
best_scores:  .skip 4096 # best scores per total_index, best_scores
