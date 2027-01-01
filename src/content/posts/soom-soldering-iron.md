---
title: Writing a first-person shooter for a soldering iron
description: A raycaster in under 11 KB for the CH571 RISC-V chip in a USB-C soldering iron, with a 128×32 screen and two buttons.
date: 2027-01-01T07:00:00Z
ai: I made this project with help from AI (Claude), including the game code and this write-up.
---

My USB-C soldering iron has a 60 MHz RISC-V microcontroller, a 128×32 OLED, two buttons and a motion sensor. That is a game console with an unusual accessory, so I wrote SOOM for it.

![SOOM title screen](/img/soom-title.png)

The name is a nod to Doom, but the code, map and art are original. The screenshots here come from a simulator on my PC that compiles the same game code.

## The hardware

The iron belongs to the FNIRSI HS-01 family and uses a WCH CH571F with 192 KB of flash. [IronOS](https://github.com/Ralim/IronOS) has a port for it, which made it a very useful reference for the pins and the display settings.

Before you try anything similar: **reading the flash is disabled on my unit**. Flashing through the chip's ROM bootloader erases the vendor firmware, including its bootloader, and you cannot dump it first. I had an official update file for the application part, but the original bootloader is gone for good and I had to write a replacement.

## Safety first

A game has no business heating the tip. The heater is on pin PB23, and SOOM drives it low at startup and never touches it again:

```c
static void heater_off(void) {
  GPIOB_ResetBits(TIP_PWM_Pin);
  GPIOB_ModeCfg(TIP_PWM_Pin, GPIO_ModeOut_PP_5mA);
}
```

## Walls without floating point

It is a classic grid raycaster: one ray per column, 128 rays per frame. The chip has no FPU, so everything is fixed point. Positions use 8 fractional bits, so one map cell is 256 units. Directions use 12 bits, and a full turn is 512 steps, which makes wrapping an angle a single AND:

```c
static inline int32_t isin(int a) { return SIN_TAB[a & 511]; }
static inline int32_t icos(int a) { return SIN_TAB[(a + 128) & 511]; }
```

Each ray also stores its distance. Enemies use that depth buffer to hide behind walls, and the gun uses the middle entry to decide whether a shot reaches anything.

## Shading with one bit

The OLED has no grey. Distance is shown with a 4×4 ordered dither: far walls light fewer pixels. Side-facing walls are darker, and bright outlines keep the shapes readable when everything else turns into dots.

![A one-eyed enemy between brick walls](/img/soom-game.png)

## Two buttons, five actions

| Input | Action |
|---|---|
| Hold A | Turn left |
| Hold B | Turn right |
| Hold both | Walk forward |
| Tap both | Fire |
| Shake the iron | Fire |

The motion sensor is a simple ball switch that exists to wake the iron up. Three or more edges within six frames count as a deliberate shake.

## The result

One 16×16 map, seven one-eyed blobs, a frame limiter set for about 30 FPS and a 10,844-byte binary. Most of the 192 KB is still free, so the same iron can hold its stock firmware, IronOS and the game side by side, with a small boot menu to choose between them.
