---
title: Reviving a dead laptop with a Raspberry Pi Pico
description: My HP laptop's BIOS update stopped halfway and the machine was dead. A Pico read the flash chip, and a repaired image brought it back.
date: 2027-01-01T13:00:00Z
ai: Written with help from AI (Claude), from my terminal history and the flash dumps I kept.
---

In April 2026 my HP Victus 15 stopped working completely in the middle of a BIOS update from F.26 to F.33. A laptop in that state cannot run a repair tool, because the thing that is broken is what starts everything else.

The BIOS lives in a small flash chip on the motherboard, though, and that chip does not need the laptop to work. Anything that speaks SPI can read and write it. I used a Raspberry Pi Pico.

## Turning the Pico into a programmer

[pico-serprog](https://github.com/stacksmashing/pico-serprog) makes the Pico speak serprog, a protocol that flashrom and similar tools understand. Hold the BOOTSEL button while plugging the Pico in, and copy the `.uf2` file onto the drive that appears. It then shows up as a serial port, `/dev/ttyACM0`.

The firmware fixes the Pico's side of the wiring. The chip's side is the usual layout for an 8-pin SPI flash, so check it against the datasheet of yours:

![Wiring: GP1 to CS, GP2 to CLK, GP3 to DI, GP4 to DO, plus ground and 3.3 V](/img/pico-flash-wiring.png)

I soldered the wires directly on the motherboard and left the chip in place. An SOIC-8 test clip does the same job without soldering, if you have one.

Before connecting anything:

- **Unplug the charger and disconnect the laptop's battery.**
- **Check the chip's voltage.** Mine is an XM25QH128A, a 3.3 V part. Some laptops use 1.8 V chips, and the Pico would damage those without a level shifter.
- **Find pin 1.** It is marked with a dot. Connecting the chip backwards can destroy it.
- Keep the wires short. WP (pin 3) and HOLD (pin 7) have to be high, which the motherboard normally takes care of.

## Read it three times

It took me a while to get a dump. Linux had not loaded the serial driver, I needed root for the port, and several attempts with flashrom led nowhere. I switched to [flashprog](https://flashprog.org/), a fork of it, and that worked:

```sh
sudo modprobe cdc_acm
sudo flashprog -p serprog:dev=/dev/ttyACM0:115200 -r dump.bin
sudo flashprog -p serprog:dev=/dev/ttyACM0:115200 -r dump2.bin
sudo flashprog -p serprog:dev=/dev/ttyACM0:115200 -r dump3.bin
sha256sum dump*.bin
```

Each read of the 16 MB chip took about 45 seconds. The three hashes were identical, and that matters more than it sounds. A loose wire gives you a file of the right size with a few wrong bits. If two reads differ, fix the connection and do not write anything.

Keep that dump for good. Even from a broken BIOS, it holds data that exists nowhere else.

## What was wrong

![The flash before, HP's image, and the repaired image side by side](/img/bios-flash-map.png)

HP's update package contains a full 16 MB image, so I could compare it with the dump. Mine contained two BIOS versions. Much of F.33 was there, but 3.5 MB below the place it starts from. The place it starts from still had F.26.

That looks like an update that first saves the new version in a spare area and then copies it into position, and never finished the second step. The dump shows where it stopped, but not why.

## Do not just write HP's file

With a full image from HP, the obvious step is to write it to the chip. That would lose what is specific to this laptop. So I combined the two:

| Part of the chip | Taken from |
|---|---|
| Flash descriptor and the first 2 MB, with the data of Intel's Management Engine | my dump |
| 6 KB at 8 MB, with the serial number and board identity | my dump |
| Everything else, including the rest of the ME and the BIOS | HP's F.33 image |

[UEFITool](https://github.com/LongSoft/UEFITool) and coreboot's `ifdtool` show where each region begins. The offsets above are for my board and this version only. On another laptop they will be different.

This is also why you should never use a dump from someone else's laptop as it is, or post your own. It contains serial numbers and other identifiers.

## Writing it back

```sh
sudo flashprog -p serprog:dev=/dev/ttyACM0:115200 -w patched.bin
```

Erasing, writing and verifying took 4 minutes and 45 seconds. The laptop started again, and it still runs F.33 today.

## What I would tell myself

- A half-finished update does not mean a dead motherboard. If the chip can be read, there is a good chance.
- Save a dump while the laptop still works. It makes all of this much easier.
- Make the dump before trying any fix, and trust it only when several reads match.

I have since built [an editor for the hidden settings in this BIOS](/posts/hp-victus-hidden-bios-settings/).
