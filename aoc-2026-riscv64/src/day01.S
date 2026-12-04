.include "lib/debug.inc"
# Day 01

#define input_index s2
#define input_count s4
#define input_addr s5
#define input_end_addr s3
#define current_id s6
#define addr_for_id s7

  .text
  .globl _start
_start:
  # sp -> argc, argv[0], argv[1]
  ld    a0, 16(sp)                  # argv[1] = input path
  call  read_file                   # a0 = buf, a1 = len

  add   input_end_addr, a0, a1                  # end pointer
  li    input_count, 0                       # total
  mv    input_addr, a0
  li addr_for_id, 0

# t0 = raw input unsigned byte
# t1 = ascii value, -'0' = -48 imm (0 is 48 in ascii)
# t2 = 10 stored as const
  li    current_id, 0                       # current number
  li    t2, 10
loop:
  bgeu  input_addr, input_end_addr, find_best
  lbu   t0, 0(input_addr)
  addi  input_addr, input_addr, 1
  addi  t1, t0, -'0'
  bgeu  t1, t2, not_digit           # unsigned trick: catches <'0' and >'9'
  mul   current_id, current_id, t2
  add   current_id, current_id, t1
  j     loop
not_digit:
  add   s0, s0, current_id
  li    a0, 0
# Print value
  add   a0, a0, current_id
  DBG "id"
  call  print_u64
# Store in inputs
  j find_addr
store_id:
    lh t3, 2(addr_for_id)
    addi t3, t3, 1
    li a0, 0
    add a0, a0, t3
    DBG "counter"
    call print_u64
    sh t3, 2(addr_for_id) # store increased counter
# Reset current word
  li    current_id, 0
  j     loop

# Find new address for id
# when it matches return the orginal location
# increase counter if it is a new one
find_addr:
    li t3, 0 # index
    la t0, inputs # current address

loop_find_addr:
    slli addr_for_id, t3, 2 # 4-bytes per value
    add addr_for_id, addr_for_id, t0
    bgeu t3, input_count, new_addr

    lh t4, 0(addr_for_id) # load the value
    beq t4, current_id, store_id

    # index++
    addi t3, t3, 1
    j loop_find_addr

new_addr:
DBG "adding new addr"
    addi input_count, input_count, 1
    sh current_id, 0(addr_for_id)
    j store_id

find_best:
    li t3, 0 # index
    la t6, best_3_inputs
loop_find_best:
    bgeu t3, input_count, done
    # load value
    slli addr_for_id, t3, 2 # 4-bytes per value
    la t0, inputs # current address
    add addr_for_id, addr_for_id, t0

    # index++
    addi t3, t3, 1

    lh t4, 2(addr_for_id) # load the counter
first_check:
    lh t5, 2(t6) # best counter
    bltu t4, t5, second_check
    DBG "better 1st"
# move 2 -> 3
    lw t2, 4(t6)
    sw t2, 8(t6)
# move 1 -> 2
    lw t2, 0(t6)
    sw t2, 4(t6)
# new 1
    lw t2, 0(addr_for_id)
    sw t2, 0(t6)
    mv a0, t4
    call print_u64
    j loop_find_best

second_check:
    lh t5, 6(t6) # 2nd best
    bltu t4, t5, third_check
    DBG "better 2nd"
# move 2 -> 3
    lw t2, 4(t6)
    sw t2, 8(t6)
# new 2
    lw t2, 0(addr_for_id)
    sw t2, 4(t6)
    mv a0, t4
    call print_u64
    j loop_find_best

third_check:
    lh t5, 10(t6) # 2nd best
    bltu t4, t5, no_improvement
    DBG "better 3rd"
# new 3
    lw t2, 0(addr_for_id)
    sw t2, 8(t6)
    mv a0, t4
    call print_u64

no_improvement:
    j loop_find_best

part_2:
    # store stack pointer
    addi sp, sp, -16
    sd ra, 0(sp)

    DBG "part2"
    li t3, 0 # index
    la t6, best_3_inputs
loop_find_least:
    bgeu t3, input_count, part_2_end
    # load value
    slli addr_for_id, t3, 2 # 4-bytes per value
    la t0, inputs # current address
    add addr_for_id, addr_for_id, t0

    # index++
    addi t3, t3, 1

    lh t4, 2(addr_for_id) # load the counter
lowest_check:
    lh t5, 2(t6) # best counter
    bltu t5, t4, second_lowest_check
# move 2 -> 3
    lw t2, 4(t6)
    sw t2, 8(t6)
# move 1 -> 2
    lw t2, 0(t6)
    sw t2, 4(t6)
# new 1
    lw t2, 0(addr_for_id)
    sw t2, 0(t6)
    j loop_find_least

second_lowest_check:
    lh t5, 6(t6) # 2nd best
    bltu t5, t4, second_third_check # move 2 -> 3
    lw t2, 4(t6)
    sw t2, 8(t6)
# new 2
    lw t2, 0(addr_for_id)
    sw t2, 4(t6)
    mv a0, t4
    call print_u64
    j loop_find_least

second_third_check:
    lh t5, 10(t6) # 2nd best
    bltu t5, t4, least_no_improvement
# new 3
    lw t2, 0(addr_for_id)
    sw t2, 8(t6)
    mv a0, t4
    call print_u64

least_no_improvement:
    j loop_find_least
part_2_end:
    call print_3_best

    # restore stack pointer
    ld ra, 0(sp)
    addi sp, sp, 16
    ret

print_3_best:
    # store stack pointer
    addi sp, sp, -16
    sd ra, 0(sp)

    la t0, best_3_inputs
    lh t1, 0(t0)
    lh t2, 4(t0)
    lh t3, 8(t0)
    mv a0, t1
    mul t0, t1, t2
    mul t0, t0, t3
    mv a0, t0
    call  print_u64

    # restore stack pointer
    ld ra, 0(sp)
    addi sp, sp, 16
    ret


done:
DBG "done"
    call print_3_best
    call part_2
  li    a0, 0
  call  exit

# 2 bytes = ID, 2 bytes = counter
  .bss
  .balign 8
inputs:  .skip 4096

  .bss
  .balign 8
best_3_inputs: .skip 12 # 3 x 4 bytes

