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

.macro GET_VALUE x, y
    mv a0, \x
    mv a1, \y
    call get_map_value
.endm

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
    call part_1
    call print_u64
    call part_2
    call print_u64

    call done

part_1:
    addi sp, sp, -16
    sd ra, 0(sp)
    la a0, count_rasters
    call iterate_values
    ld ra, 0(sp)
    addi sp, sp, 16
    ret

part_2:
    addi sp, sp, -16
    sd ra, 0(sp)
    la a0, count_angled_rasters
    call iterate_values
    ld ra, 0(sp)
    addi sp, sp, 16
    ret

# a0 = x, a1 = y, returns valid rasters
count_angled_rasters:
    addi sp, sp, -80
    sd ra, 0(sp)
    sd s2, 8(sp) # x
    mv s2, a0
    sd s3, 16(sp) # y
    mv s3, a1
    sd s4, 24(sp) # length x
    la t0, max_x
    lbu s4, 0(t0)
    addi s4, s4, 1
    sd s5, 32(sp) # length y
    la t0, max_y
    lbu s5, 0(t0)
    addi s5, s5, 1
    sd s6, 40(sp)
    li s6, 0
    sd s7, 48(sp)
    mv s7, a0 # original x
    sd s8, 56(sp)
    mv s8, a1 # original y
    sd s9, 64(sp) # delta x
    li s9, 0
    sd s10, 72(sp) # delta y
    li s10, 0

1: # iterate y
    addi s3, s3, 1 # start at y + 1
    bgeu s3, s5, 3f # end
    mv s2, s7 # reset x
    j 21f

2: # iterate x
    addi s2, s2, 1 # FIXME: must happen after check
    bgeu s2, s4, 1b
21:
    GET_VALUE s2, s3
    beqz a0, 2b

    # check next 2 points
    sub s9, s2, s7
    sub s10, s3, s8
    # third point
    add a0, s2, s10 # x1 + delta Y
    bge a0, s4, 2b
    sub a1, s3, s9 # y1 - delta X
    bltz a1, 2b # y < 0
    call get_map_value
    beqz a0, 2b
    # fourth point
    add a0, s2, s10 # x1 + delta Y
    sub a0, a0, s9 # x1 - delta x
    bltz a0, 2b
    sub a1, s3, s9 # y1 - delta X
    sub a1, a1, s10 # y1 - delta Y
    bltz a1, 2b # x < 0
    call get_map_value
    beqz a0, 2b

    # add valid raster
    addi s6, s6, 1
    j 2b

3: # done
    mv a0, s6
    ld ra, 0(sp)
    ld s2, 8(sp)
    ld s3, 16(sp)
    ld s4, 24(sp)
    ld s5, 32(sp)
    ld s6, 40(sp)
    ld s7, 48(sp)
    ld s8, 56(sp)
    ld s9, 64(sp)
    ld s10, 72(sp)
    addi sp, sp, 80
    ret

# a0 = callback
iterate_values:
    addi sp, sp, -64
    sd ra, 0(sp)
    sd s2, 8(sp) # x
    li s2, 0
    sd s3, 16(sp) # y
    li s3, 0
    sd s4, 24(sp) # length x
    la t0, max_x
    lbu s4, 0(t0)
    addi s4, s4, 1
    sd s5, 32(sp) # length y
    la t0, max_y
    lbu s5, 0(t0)
    addi s5, s5, 1
    sd s6, 40(sp)
    li s6, 0
    sd s7, 48(sp)
    mv s7, a0

    # iterate over all possible start positions
    # loop height
1:
    mv a0, s2
    mv a1, s3
    call get_map_value # check current position
    beqz a0, y_bump

    mv a0, s2
    mv a1, s3
    jalr ra, 0(s7) # execute callback
    add s6, s6, a0

    # loop width
y_bump:
    addi s3, s3, 1
    bltu s3, s5, 1b
    li s3, 0

x_bump:
    addi s2, s2, 1
    bltu s2, s4, 1b

    mv a0, s6
    ld ra, 0(sp)
    ld s2, 8(sp)
    ld s3, 16(sp)
    ld s4, 24(sp)
    ld s5, 32(sp)
    ld s6, 40(sp)
    ld s7, 48(sp)
    addi sp, sp, 64
    ret

# a0 = x, a1 = y, returns valid rasters
count_rasters:
    addi sp, sp, -64
    sd ra, 0(sp)
    sd s2, 8(sp) # x
    mv s2, a0
    sd s3, 16(sp) # y
    mv s3, a1
    sd s4, 24(sp) # length x
    la t0, max_x
    lbu s4, 0(t0)
    addi s4, s4, 1
    sd s5, 32(sp) # length y
    la t0, max_y
    lbu s5, 0(t0)
    addi s5, s5, 1
    sd s6, 40(sp)
    li s6, 0
    sd s7, 48(sp)
    mv s7, a0 # original x
    sd s8, 56(sp)
    mv s8, a1 # original y

1: # iterate x
    addi s2, s2, 1
    bgeu s2, s4, 3f # end
    mv s3, s8 # reset y
    GET_VALUE s2, s3
    beqz a0, 1b # continue

2: # iterate y
    addi s3, s3, 1
    bgeu s3, s5, 1b
    GET_VALUE s2, s3
    beqz a0, 2b
    mv a0, s7
    mv a1, s3
    call get_map_value
    beqz a0, 2b
    # check length
    sub t0, s2, s7
    sub t1, s3, s8
    bne t0, t1, 2b
    # add valid raster
    addi s6, s6, 1
    j 2b

3: # done
    mv a0, s6
    ld ra, 0(sp)
    ld s2, 8(sp)
    ld s3, 16(sp)
    ld s4, 24(sp)
    ld s5, 32(sp)
    ld s6, 40(sp)
    ld s7, 48(sp)
    ld s8, 56(sp)
    addi sp, sp, 64
    ret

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
    addi s5, s5, 1 # y++
2:
    addi s1, s1, 1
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
    li    a0, 0
    call  exit
