---
title: Unpacking Jiagu without running the app
description: The file format of an open-source Android packer, and why a static script is enough to recover every DEX.
date: 2027-01-01T08:00:00Z
ai: Research and tooling are my own. AI (Claude) helped write this post.
---

While analysing [an Android RAT](/posts/iranian-sms-rat/) I hit a packer I had no tool for. It turned out to be based on [Frezrik/Jiagu](https://github.com/Frezrik/Jiagu), an open-source project. "Jiagu" just means hardening in Chinese, so do not confuse it with the commercial packers that carry the same word in their name.

The keys are constants, so nothing has to be executed. No emulator, no Frida, no memory dump.

## A ZIP that claims to be encrypted

The first obstacle comes before the DEX. Python refuses to open the APK:

```text
File 'classes.dex' is encrypted, password required for extraction
```

There is no password. Bit 0 of the general purpose flag is set in the ZIP central directory. Android ignores it and installs the APK, while many analysis tools believe it. Clearing the bit in each central directory header is the whole fix:

```python
# PK\x01\x02 found at offset i, flags are at +8
data[i + 8] &= 0xFE
```

## Layout of the packed DEX

`classes.dex` is a valid loader DEX with a payload glued to the end:

| Part | Size | Protection |
|---|---|---|
| Shell DEX | N bytes | none |
| Length of the Application name | 1 byte | AES |
| Application name | variable | AES |
| Size of DEX 1, big-endian | 4 bytes | AES |
| DEX 1 | variable | AES on the part inside the first 512 bytes |
| Size of DEX 2 | 4 bytes | none |
| DEX 2 | variable | first 112 bytes XORed |
| More DEX files | | same as DEX 2 |
| N, the shell DEX size | 4 bytes | none |

So parsing starts from the end: the last four bytes say where the shell stops and the payload begins.

## Undoing the encryption

Only the first 512 bytes of the payload go through AES-128-CBC. PKCS padding adds one block, so the encrypted region is 528 bytes:

```python
AES_KEY = b"bajk3b4j3bvuoa3h"
AES_IV  = b"mers46ha35ga23hn"

head = unpad(AES.new(AES_KEY, AES.MODE_CBC, AES_IV).decrypt(payload[:528]), 16)
payload = head + payload[528:]
```

That covers the header of the first DEX. Every later DEX has its first 112 bytes XORed with `0x66`. The number is not random: `0x70` bytes is exactly the size of a DEX header. Without it, a scan for the `dex\n` magic finds nothing, even though the rest of the file sits there in plain form.

```python
for i in range(112):
    dex[i] ^= 0x66
```

Then read a size, cut out a DEX, and repeat until the payload ends.

## Putting the app back together

The recovered Application name matters. The packer replaces `android:name` in the manifest with its own loader class, so a rebuilt APK needs the original value back. For static analysis you can skip this and open the DEX files in jadx directly.

## Checking it

To confirm that the description above is complete, I packed two random DEX-shaped files by following the table, set the fake encryption bit, and ran the published script on the result. Both files came back byte for byte.

## Limits

The [unpacker](https://github.com/SafaSafari/jiagu_unpacker) expects these exact constants. Anyone can change the key and rebuild the packer. In that case the layout probably still holds, and the new key has to come from the native library inside the APK.
