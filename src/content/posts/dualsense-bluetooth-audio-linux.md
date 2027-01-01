---
title: DualSense speaker, mic and haptics over Bluetooth on Linux
description: Why the controller's audio disappears without a cable, and how a seven-line kernel patch plus vDS Mango brings it back.
date: 2027-01-01T06:00:00Z
ai: I did this setup with help from AI (Claude), which also helped write this post. The kernel patch and vDS Mango are by M0n7y5.
---

Plug a DualSense into a Linux machine with USB and it shows up as a sound card: speaker, microphone, headphone jack and the haptic motors. Connect it over Bluetooth and all of that disappears. Only the input device remains.

I got everything working wirelessly on a self-built kernel. Both important pieces were written by [M0n7y5](https://github.com/M0n7y5); this post explains how they fit together and how I used them without switching distributions.

## Why there is no sound

Over USB the controller exposes a standard audio interface. Over Bluetooth it does not use the normal audio profiles. Audio travels inside the same HID reports that carry buttons and sticks, so the system has no sound card to show.

[vDS Mango](https://github.com/M0n7y5/vds-mango) solves this in user space. It talks to the controller over Bluetooth and uses the kernel's `vhci_hcd` virtual USB host to present a wired DualSense. Games and PipeWire see the USB device they already know.

## Why the kernel needs a patch

Input report `0x31` can contain controller state or microphone audio. The low four bits of the byte after the report ID say which. The stock `hid-playstation` driver did not check them, so microphone samples were parsed as input. With audio enabled, the controller pressed buttons and moved sticks by itself.

The fix is to skip audio reports:

```c
/* Report 0x31 also carries microphone audio, which is not input. */
if (FIELD_GET(DS_INPUT_REPORT_BT_TYPE, data[1]) ==
    DS_INPUT_REPORT_BT_TYPE_AUDIO)
        return 0;
```

They still reach hidraw, which is where vDS Mango reads them.

## Rebuilding one module

vDS Mango asks for the CachyOS kernel because that kernel ships the patch. If you have the source and configuration of your running kernel, you can apply the patch there and rebuild only this driver as an external module:

```bash
patch -p1 < dualsense-bt-audio.patch
mkdir ~/hid-ps
cp drivers/hid/hid-playstation.c drivers/hid/hid-ids.h ~/hid-ps/
echo 'obj-m := hid-playstation.o' > ~/hid-ps/Makefile
make -C "$PWD" M="$HOME/hid-ps" modules
```

The module's version string has to match `uname -r` exactly. My kernel also does not enforce module signatures and Secure Boot is off. With either of those enabled you need to sign the module.

## Checking the connection

Press the PS button, then:

```bash
vdsctl list
```

It should report `"connected":true`. The new audio output has four channels: one pair for the speaker and one pair for the haptics. That second pair is why games with real DualSense support can now use full haptics without a cable.

If you later rebuild your kernel from a clean tree, check that the patch is still there. Losing it brings the phantom button presses back.
