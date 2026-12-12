# Journal AOC 2026

This is my journal of my advent of code of 2026. This journal is meant for my future self or anybody interested.

It is a new year and I wanted to challenge myself on the AOC. Recently I have completed the `Turing Complete` game on steam.
I really enjoyed building schemes with logic gates and coding in assembly using your own components. Though the coding in assembly in the game is rather limited and left me wanting for more. Hence my challenge to code in assembly this year.
I selected riscv-64 as it is a rising architecture that interests me.

This year AI has been rising quickly and it is now very common to use AI to generate code. Though I will refrain from using AI to generate any code for this challenge. My goal is to improve my assembly reading / writing skills, not to figure out everything myself. I will not refrain from using AI to debug, get advice or to setup my tooling.

## Preparation

As I have never written any riscv-64 assembly before I need some guidance to start coding in it. AI provided me with a tar containing a framework specifically for the AOC. It wrote a template, cheatsheet, folder structure and justfile to interact with the code.

## Day 1

This day was mainly about getting to know the very basics of working with assembly. My cheatsheet was permanently open in a split screen. Luckily the first day is a simple challenge where you just have to multiply the 3 highest or lowest numbers. My main focus was getting used to the environment.

### registers

The registers, yeah these were quite the challenge here, specifically the `t#` registers. I learned the hard way that these registers are not retained by convention. Each function call can freely use them and leave them as they desire. This caused really weird bugs and took me a long time to figure out. Using `s#` registers is easier, each function is meant to restore these registers to the original state before it return returns can safely use these registers throughout the lifetime of your function, I just have to remember to correctly restore them afterwards.

### jump around

If you inspect the code you can notice that I haven't created a single function in this code. I was jumping around all the time in the code. Having custom labels all over the place. Haha yeah, far from ideal.

### feedback

Afterwards I asked AI to give me some feedback. I also asked him to keep the feedback to the most important parts. As I probably did a lot of stupid stuff. Give me a break, it's my first time :D.

His points:

- don't use `s#` registers over your entire file, they are meant to be used by functions. Use functions!
- start using `gdb` more instead of trying random prints and debug statements
- plan your registers

## Day 2

Taking up the feedback of day 1. It is really an improvement to be using functions, it makes the code much easier. Spent quite some time experimenting with it and seeing what works for me. Part 1 was quite the walk in the park, it left me with quite some confidence. But then came part 2... Oh boy this door slammed in my face multiple times. I think it took me about 8 hours to get it done. I noticed that when I am writing in assembly it is a lot harder to think about the algorithm that is needed to complete the exercise. What's more, because everything you write in assembly is much more vulnerable to small errors you spend a lot time debugging each function. A lot of time got wasted on this exercise. I really missed unit tests, LSP features etc. It made me think of the meme `Am I testing this code, or is this code testing me`. I really understood why the C language was invented. Though through persistence I got through it. The thing that saved me in the end was writing down the logic in pseudo code in comments and then implementing it in assembly. My implementation was also not really pure, as I might have missed the solution because of incorrect optimizations. But hey it worked out, seeing the second star really made me happy here.

In hindsight it was a really good training. My gdb skills improved drastically. I am now capable of printing memory with things like `x/5ub &ic`. That is printing the first 5 bytes on the `ic` label in unsigned byte format. I also tweaked my gdb layout so that I can easily see the registers that I am working with. Though the thing that I perhaps miss the most is just being capable of doing a simple `console.log`. Most of the time this allows for easy debugging, I am really missing that convenience. I know it is possible through `print_str` and using labeled memory. But it is quite the hassle in comparison to `console.log`, using `gdb` feels easier to be fair.

### feedback

- write your logic beforehand in comments
- the logic error, (skipping paths that are smaller then the current best, losing potential improvements), I succeeded the part 2 with a bit of luck
- some other minor issues

## Day 3

Day 3 was a challenge that didn't require a lot of code, just correct calculations. It went a lot smoother than day 2.
A colleague of mine mentioned that you can use macros. I tried using them during this challenge, though to be fair, I used them in a bad way.
But I do see the potential they bring, and I can see myself using more macros in the coming days.
I also tried out function pointers, callbacks basically. It was surprisingly simple; I'm getting used to the ra register. In general it felt like a good day, and I can feel myself improving. Perhaps I will need to build some sort of default map library, like I did in previous editions.
