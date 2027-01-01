---
title: Talking to a Razer headset from Linux
description: Razer's app changes the Barracuda X's game mode and equalizer over Bluetooth LE. The packets turn out to be four bytes long.
date: 2027-01-01T11:00:00Z
ai: I made this project with help from AI (Claude), including the analysis, the code and this write-up.
---

The Razer Barracuda X has a low-latency game mode and a few equalizer presets. Over Bluetooth, the way to change them is Razer's phone app. I use Linux, so I decompiled the Android app to see what it sends.

## Finding the right headset

The app supports many products, and each has a class that lists its features and how to reach them. The 2022 Barracuda X is called `mabel_t3` inside the app. The newer Barracuda X with lighting is `mabel_t3c`, and it uses a different protocol.

That difference matters. The names are nearly the same, and bytes copied from the wrong class look perfectly reasonable.

Settings go over Bluetooth LE. There is one characteristic to write to and one that sends replies, both under service `fd65`.

## The packets

![Three packets: read game mode is 14 00 00, game mode on is 94 00 01 01, and the movie equalizer is 93 00 01 09](/img/barracuda-packets.png)

Every setting has a number. To read one, you send the number and two zeros. To write one, you add `0x80` to the number, then send a zero, the length and the value.

| Setting | Number | Values |
|---|---|---|
| Equalizer | `13` | `00` default, `07` game, `08` music, `09` movie |
| Game mode | `14` | `00` off, `01` on |
| Battery | `21` | percent, read only |

In a reply, the value is the fourth byte.

## The mistake in my first version

My first scripts sent `94 00 01` to turn game mode on and `94 01 00` to turn it off. They look like a command with two different arguments. With the layout above, the first one says "one byte follows" and then ends.

The decompiler had given up on exactly that method, and the scripts filled the gap with a guess. Running jadx again with `--show-bad-code` printed it:

```java
byte[] bArr2 = {-108, 0, 1};   // 94 00 01
// enabled
bArrN = q40.N(bArr2, new byte[]{1});
// disabled
bArrN = q40.N(bArr2, new byte[]{0});
```

`q40.N` joins two arrays, so the real packets are `94 00 01 01` and `94 00 01 00`. When a decompiler skips a method, that gap is the first thing to fill.

## The script

[barracuda-x-linux](https://github.com/SafaSafari/barracuda-x-linux) is one Python file:

```sh
./barracuda.py                 # battery, game mode, equalizer
./barracuda.py game on
./barracuda.py eq movie
```

After each change it reads the setting back, so it never reports success just because a packet was sent.

The packets match the app, and the tests run against a simulated headset, but **I have not run this cleaned-up version on the real one yet**. If you have a 2022 Barracuda X, run it with `-v` and tell me what it prints.
