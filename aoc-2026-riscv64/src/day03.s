# Day 03 — copy with: make new DAY=XX
# Example logic: sums every unsigned integer in the input.


# input matrix is 141 x 141 = 19881
# data raster of 20 000 bytes
# location = x * width + y

  .bss
  .balign 8
max_x:  .skip 8
input_map:  .skip 20000
max_y:  .skip 8

    .text
    .globl _start
_start:
    .option push
    .option norelax          # otherwise ld "relaxes" this la into gp+offset too!
        la gp, __global_pointer$
    .option pop
    # sp -> argc, argv[0], argv[1]
    ld    a0, 16(sp)                  # argv[1] = input path
    call  read_file                   # a0 = buf, a1 = len
    call parse_input_map

    add   t3, a0, a1                  # end pointer
    li    s0, 0                       # total
    li    s1, 0                       # current number
    li    t2, 10
    call done

# a0 = buf, a1 = len
parse_input_map:
    addi sp, sp, -48
    sd ra, 0(sp)
    sd s1, 8(sp)
    li s1, 0 # index
    sd s2, 16(sp)
    mv s2, a0 # buffer address
    sd s3, 24(sp)
    mv s3, a1 # total
    sd s4, 32(sp)
    li s4, 0 # x count
    sd s5, 40(sp)
    li s5, 0 # y count

1:
    add t0, s2, s1 # current address
    lb t1, 0(t0) # current char
    # = '.' value = 0, '#' value = 1, '\n' = reset x count
    li t2, 0 # T2 = the map value
    li t3, '.'
    beq t1, t3, 11f
    li t3, '#'
    beq t1, t3, 10f
    # branch to reset x value
    addi s4, s4, 1  # x++
    li s5, 0        # y =0
    j 2f

10:
    li t2, 1
11: # branch to store map value
    mv a0, s4
    mv a1, s5
    mv a2, t2
    call set_map_value
2:
    addi s1, s1, 1
    addi s5, s5, 1 # y++
    bltu s1, s3, 1b

    ld ra, 0(sp)
    ld s1, 8(sp)
    ld s2, 16(sp)
    ld s3, 24(sp)
    ld s4, 32(sp)
    ld s5, 40(sp)
    addi sp, sp, 48
    ret


# a0 = x value
# a1 = y value
# returns input_map_address
get_coord_address:
    la t0, max_y
    lbu t1, 0(t0) # max_y
    addi t1, t1, 1 # length y = max_y + 1
    mul t2, a0, t1 # x * length y
    add t2, t2, a1 # + y
    la t0, input_map
    add a0, t0, t2
    ret

# a0 = x value
# a1 = y value
# returns input_map byte
get_map_value:
    addi sp, sp, -16
    sd ra, 0(sp)
    call get_coord_address
    lb a0, 0(a0)
    # restore sp
    ld ra, 0(sp)
    addi sp, sp, 16
    ret

# a0 = x value
# a1 = y value
# a2 = map value
set_map_value:
    addi sp, sp, -16
    sd ra, 0(sp)
    # update max_x
    la t0, max_x
    lbu t1, 0(t0)
    bltu a0, t1, 1f
    sb a0, 0(t0)
1:
    # update max_y
    la t0, max_y
    lbu t1, 0(t0)
    bltu a1, t1, 2f
    sb a1, 0(t0)
2:
    call get_coord_address
    sb a2, 0(a0)
    # restore sp
    ld ra, 0(sp)
    addi sp, sp, 16
    ret

done:
    add   a0, s0, s1                  # flush last number
    call  print_u64
    li    a0, 0
    call  exit
