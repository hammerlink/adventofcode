# Journal AOC 2026

This is my journal of my advent of code of 2026. This journal is meant for my future self or anybody interested.

It is a new year and I wanted to challenge myself on the AOC. Recently I have completed the `Turing Complete` game on steam.
I really enjoyed building schemes with logic gates and coding in assembly using your own components. Though the coding in assembly in the game is rather limited and left me wanting for more. Hence my challenge to code in assembly this year.
I selected riscv-64 as it is a rising architecture that interests me.

This year AI has been rising quickly and it is now very common to use AI to generate code. Though I will refrain from using AI to generate any code for this challenge. My goal is to improve my assembly reading / writing skills, not to figure out everything myself. I will not refrain from using AI to debug, get advise or to setup my tooling.

## Preparation

As I have never written any riscv-64 assembly before I need some guidance to start coding in it. AI provided me with a tar containing a framework specifically for the AOC. It wrote a template, cheatsheet, folder structure and justfile to interact with the code.

## Day 1

This day was mainly about getting to know the very basics of working with assembly. My cheatsheet was permanently open in a split screen. Luckily the first day is a simple challenge where you just have multiply the 3 highest or lowest numbers. My main focus was getting used to the environment.

### registers

The registers, yeah these were quite the challenge here, specifically the `t#` registers. I learned the hard way that these registers are not retained by convention. Each function call can freely use them and leave them as they desire. Only the `s#` registers are meant to be left untouched by functions. This caused really weird bugs and took me a long time to figure out.

### jump around

If you inspect the code you can notice that I haven't created a single function in this code. I was jumping around all the time in the code. Having custom labels all over the place. Haha yeah, far from ideal.

### feedback

Afterwards I asked AI to give me some feedback. I also asked him to keep to feedback to the most important parts. As I probably did a lot of stupid stuff. Give me a break, it's my first time :D.

His points:

- don't use `s#` registers over your entire file, they are meant to be used by functions. Use functions!
- start using `gdb` more instead of trying random prints and debug statements
- plan your registers
