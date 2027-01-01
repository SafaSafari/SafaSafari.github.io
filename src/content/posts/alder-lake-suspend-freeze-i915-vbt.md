---
title: The laptop screen that does not exist
description: My Alder Lake laptop froze after waking from sleep on Linux. Its firmware describes a second built-in screen, and i915 believes it.
date: 2027-01-01T14:00:00Z
ai: I worked on this with help from AI (Claude), which also helped write this post.
---

My HP Victus 15 has a 12th generation Intel processor, an i5-12450H. On Linux it would go to sleep and then freeze with a black screen when it woke up.

The explanation and the fix come from the Arch community: [a long forum thread](https://bbs.archlinux.org/viewtopic.php?id=284176) and [the Arch Wiki page](https://wiki.archlinux.org/title/Intel_graphics#Freeze_after_wake_from_sleep/suspend_with_Raptor_Lake_and_Alder_Lake-P) that grew out of it. This post is about what I found on my laptop, a port of the patch to kernel 6.19, and a side effect of it that I only noticed later.

## What the firmware claims

The graphics driver, i915, cannot guess which screens a laptop has. It reads a table from the firmware called the VBT, the Video BIOS Table. Linux lets you save it:

```sh
sudo cat /sys/kernel/debug/dri/0000:00:02.0/i915_vbt > vbt.bin
```

`intel_vbt_decode` prints it in readable form. These are the entries in mine that have a display type:

| Handle | Type | Port | What it is |
|---|---|---|---|
| `0x0008` | `0x1806` | A | the built-in screen |
| `0x0080` | `0x1806` | B | a second built-in screen |
| `0x0040`, `0x0020`, `0x0010`, `0x0002` | `0x68c6` | USB-C | four DisplayPort outputs |

The laptop has one screen. The second entry is wrong, but i915 has no way to know that, so it sets up port B as well. According to the thread, this duplicate is what breaks waking up.

Windows copes with it, so laptop makers have little reason to fix it. HP, Xiaomi and Tuxedo machines all come up in the thread.

## The patch

In January 2024 the forum user **Algernop** posted a patch that makes the driver skip the second entry. Other users confirmed it, but it stopped applying around kernel 6.11 because the code around it changed.

This is the version I run, adapted to the zen kernel 6.19.11, in `drivers/gpu/drm/i915/display/intel_bios.c`:

```diff
 	struct intel_bios_encoder_data *devdata;
-
+	int n = 0;
 	list_for_each_entry(devdata, &display->vbt.display_devices, node)
-		func(display, devdata);
+		if (n != 1){
+			func(display, devdata);
+			n++;
+		}
 }
```

It works. I have used this kernel since April, and the laptop sleeps and wakes normally in S3, the deep sleep mode.

## It skips more than it says

Look at the counter again. It goes from 0 to 1 after the first entry. From then on `n != 1` is false, so nothing increases it any more. The code reads like "skip the second entry", but it does "use only the first".

On my laptop that also drops the four USB-C entries. The kernel confirms it, because Intel's card has a single output left:

```console
$ ls -d /sys/class/drm/card1-*
/sys/class/drm/card1-eDP-1
```

I had not noticed, since the HDMI port here is wired to the NVIDIA card. On a laptop where HDMI goes through Intel, this patch would turn it off.

Another user, **sebale16**, saw the same problem and posted a version in November 2025 that skips only duplicates, meaning entries with the same type *and* the same port. That worked on their Meteor Lake machine. It would not help mine, where the false entry has its own port.

For my table, the simplest rule is to name the entry:

```c
list_for_each_entry(devdata, &display->vbt.display_devices, node) {
	if (devdata->child.handle == DEVICE_HANDLE_LFP2)
		continue;
	func(display, devdata);
}
```

`LFP2` is the driver's name for handle `0x0080`, the second built-in screen. Do not use this on a laptop that really has two. I have checked that it compiles and that it keeps the right entries from my table, but **I have not booted it yet**.

## You may not need a patch

A patched kernel has to be rebuilt for every update, which is why I am still on 6.19. Algernop has since moved to a better way, and it is the one the wiki now recommends: fix the table instead of the driver.

1. Save the VBT as above.
2. In a hex editor, set the type of the false entry to `00 00`. In my file those are the two bytes at `0x1b2`. Find them in your own file, because the position can differ.
3. Save it as `/usr/lib/firmware/i915/modified_vbt` and add that path to `FILES` in `/etc/mkinitcpio.conf`.
4. Rebuild the initramfs and add `i915.vbt_firmware=i915/modified_vbt` to the kernel parameters.

It works with the stock kernel and leaves the other outputs alone. Keep a second boot entry without the parameter in case the edited table is wrong. I have not switched to this myself yet, so follow [the wiki](https://wiki.archlinux.org/title/Intel_graphics#Freeze_after_wake_from_sleep/suspend_with_Raptor_Lake_and_Alder_Lake-P) for the details.

## Credits

- [Arch Linux forum, thread 284176](https://bbs.archlinux.org/viewtopic.php?id=284176): Algernop for the diagnosis, the original patch and the VBT method, sebale16 for the version that keeps other displays, and everyone who tested them.
- [Arch Wiki, Intel graphics](https://wiki.archlinux.org/title/Intel_graphics#Freeze_after_wake_from_sleep/suspend_with_Raptor_Lake_and_Alder_Lake-P).
- The upstream i915 reports that the wiki refers to: [5531](https://gitlab.freedesktop.org/drm/intel/-/issues/5531) and [6401](https://gitlab.freedesktop.org/drm/intel/-/issues/6401).
