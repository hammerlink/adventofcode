# Day 01 — copy with: make new DAY=XX
# Example logic: sums every unsigned integer in the input.

    .text
    .globl _start
_start:
    # sp -> argc, argv[0], argv[1]
    ld    a0, 16(sp)                  # argv[1] = input path
    call  read_file                   # a0 = buf, a1 = len

    add   t3, a0, a1                  # end pointer
    li    s0, 0                       # total
    li    s1, 0                       # current number
    li    t2, 10
loop: 
    bgeu  a0, t3, done
    lbu   t0, 0(a0)
    addi  a0, a0, 1
    addi  t1, t0, -'0'
    bgeu  t1, t2, not_digit           # unsigned trick: catches <'0' and >'9'
    mul   s1, s1, t2
    add   s1, s1, t1
    j     loop
not_digit:
    add   s0, s0, s1
    li    s1, 0
    j     loop
done:
    add   a0, s0, s1                  # flush last number
    call  print_u64
    li    a0, 0
    call  exit

# t4 = data_map_counter
# t5 = address of highest value
# t6 = highest value
    .bss
    .balign 8
data_map: .skip 4096 # 4 KiB of zeroed, writable memory
# store 8 bytes per encounter
# first 4 bytes = ID, next 4 bytes = counter
