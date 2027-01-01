---
title: Opening the 4329 settings in my HP laptop's BIOS
description: HP shows a handful of options on the Victus 15. The rest are still in the firmware, so I built a setup screen that shows them all.
date: 2027-01-01T12:00:00Z
ai: I made this project with help from AI (Claude), including most of the code and this write-up.
---

The BIOS setup on my HP Victus 15 has very little in it. The firmware underneath is a standard AMI one with the usual hundreds of Intel options, and HP simply does not show most of them. I wanted to reach them without flashing a modified BIOS.

![The setup editor's first page, with CPU, undervolt, graphics and memory settings](/img/bios-quick.png)

This is the result: a small UEFI application that starts before the operating system and edits the settings directly. The screenshots are from a demo build running in QEMU.

**A wrong value here can leave a laptop unable to boot.** Recovering may take a hardware flash programmer, [as I know from experience](/posts/unbricking-laptop-bios-raspberry-pi-pico/). The tool is for one board only, the 08A4F in the Victus 15-fa0xxx.

## Where the settings are

UEFI setup screens are described in a compact bytecode called IFR. For every question it stores the label, the help text, the allowed values, and where the answer lives: which firmware variable, at which offset, and how many bytes.

So the whole menu can be rebuilt from the BIOS update that HP publishes:

1. Unpack HP's installer and the update container inside it, which gives a 16 MB flash image.
2. Split that image with [UEFIExtract](https://github.com/LongSoft/UEFITool).
3. Parse the IFR of the setup module.
4. Read the factory defaults, which are stored in the image too.

For BIOS F.34 that gives 4329 settings in 188 forms, stored in 16 variables.

## What HP hides

![A list of settings that HP always hides](/img/bios-hidden.png)

IFR can hide a question behind a condition. Most settings depend on another setting or on the hardware, but the tool found 122 whose condition is always true. Nothing you do in the normal menu will make those appear.

Hidden does not mean useful. Many of them control parts this laptop does not have, and some may do nothing when changed. Finding an option only tells you that the firmware has a name for it.

## The editor

The application is written in C without EDK2 or gnu-efi. A Python script turns the parsed BIOS into a C header, and that is compiled into a single file of about 600 KB.

It has search, favourites, and a list of everything that differs from the defaults. Changes stay pending until you save them.

## Keeping it recoverable

Each variable is one block of bytes holding many settings, so writing one with the wrong layout could change hundreds of them. The tool does four things about that:

- It compares each variable's size with the database. If they differ, that variable is read-only.
- It copies the original variables to the EFI partition before the first save, and again before each later one.
- It reads every write back and compares it.
- It can restore the backups or the factory defaults.

This only helps while the laptop still gets far enough to start the editor. The size check is not proof either, because a BIOS update could move settings without changing the size. Rebuild the database for the version you run.

## Code

The code is on GitHub: [hp-bios-setup](https://github.com/SafaSafari/hp-bios-setup). It contains no HP files. You download the BIOS package for your laptop and the script builds the database on your machine.
