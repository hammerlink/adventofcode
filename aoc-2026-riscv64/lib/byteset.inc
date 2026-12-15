# -------------------------- byte set lib -----------------------
# always store a full byte at a time, doesn't support negative values
# 0-8 bytes = current length
# 8 + = data

.macro UBYTE_LEN byte_set_lbl, rd_len
    la t0, \byte_set_lbl
    ld \rd_len, 0(t0) # total length
.endm

.macro UBYTE_LEN_DATA byte_set_lbl, rd_len, rd_data_addr
    la t0, \byte_set_lbl
    _UBYTE_LEN_DATA t0, \rd_len, \rd_data_addr
.endm

.macro _UBYTE_LEN_DATA rs_ubyte_set_addr, rd_len, rd_data_addr
    ld \rd_len, 0(\rs_ubyte_set_addr) # total length
    add \rd_data_addr, \rs_ubyte_set_addr, 8 # data addr
.endm

.macro UBYTE_ADDR rs_data_addr, rd_ubyte_set_addr
    addi \rd_ubyte_set_addr, \rs_data_addr, -8
.endm

# a0 = byte_set_lbl, # a1 = value
ubyte_set_add:
    addi sp, sp, -32
    sd ra, 0(sp)
    sd s2, 8(sp)
    li s2, 0        # index
    sd s3, 16(sp)   # length
    sd s4, 24(sp)   # data addr
    _UBYTE_LEN_DATA a0, s3, s4
    beqz s3, 2f # empty set, no need to check

1: # check if value exists in set
    add t0, s4, s2 # value addr
    lbu t1, 0(t0)
    beq t1, a1, 3f # value exists already
    addi s2, s2, 1 # i++
    bltu s2, s3, 1b

2: # add value
    add t0, s4, s3 # byte addr
    sb a1, 0(t0)
    addi t0, s3, 1 # length++
    UBYTE_ADDR s4, t1
    sd t0, 0(t1) # update length

3: # done
    ld ra, 0(sp)
    ld s2, 8(sp)
    ld s3, 16(sp)
    ld s4, 24(sp)
    add sp, sp, 32
    ret

.macro UBYTE_SET_ADD byte_set_lbl, rs_value
    mv a1, \rs_value
    la a0, \byte_set_lbl
    call ubyte_set_add
.endm

.macro UBYTE_SET_RESET byte_set_lbl
    la t0, \byte_set_lbl
    li t1, 0
    sd t1, 0(t0) # reset length to 0
.endm

.macro UBYTE_SET_ITER byte_set_lbl, callback_lbl
    UBYTE_LEN_DATA \byte_set_lbl, a0, a1
    la a2, \callback_lbl
    call ubyte_iter
.endm

# a0 = data addr, a1 = length, a2 = callback (a0 = value, a1 = index)
ubyte_iter:
    addi sp, sp, -48
    sd ra, 0(sp)
    sd s2, 8(sp)
    li s2, 0        # index
    sd s3, 16(sp)
    mv s3, a1       # length
    sd s4, 24(sp)
    mv s4, a0       # data addr
    sd s5, 32(sp)
    mv s5, a2       # callback addr

1:
    bge s2, s3, 2f
    add t0, s4, s2
    lbu a0, 0(t0)
    mv a1, s2
    jalr s5

    addi s2, s2, 1
    j 1b

2:
    ld ra, 0(sp)
    ld s2, 8(sp)
    ld s3, 16(sp)
    ld s4, 24(sp)
    ld s5, 32(sp)
    addi sp, sp, 48
    ret

# byte set remove
# if index == length -1, length--
# if index < length - 1, set index -1 on current index, length--
