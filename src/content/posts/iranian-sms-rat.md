---
title: Inside an Android RAT sold as a service in Iran
description: A packed Basic4Android RAT that reads bank SMS, steals Rubika login codes, looks for 50+ crypto apps and keeps working over SMS when the victim goes offline.
date: 2027-01-01T09:00:00Z
ai: Research and tooling are my own. AI (Claude) helped write this post.
translation: iranian-sms-rat-fa
---

In October 2025 someone's Telegram account was hijacked and started sending phishing messages to their contacts. I took the app behind a campaign like that apart and [posted the findings on X](https://x.com/SafaSafari3/status/1983615070916772304). This is the longer version.

The people behind this RAT do not only use it. They sell it as a service, with a Telegram channel, customers and limited-time discounts. I have removed the brand name here, because it would only be free advertising.

## Getting past the packer

The APK's `classes.dex` is only a loader. The real code is encrypted and appended to it by a packer based on the open-source [Jiagu](https://github.com/Frezrik/Jiagu) project. I could not find an unpacker for it, so I wrote [jiagu_unpacker](https://github.com/SafaSafari/jiagu_unpacker). The format is covered in [a separate post](/posts/unpacking-jiagu/).

## Written in Basic4Android

After unpacking, the package tree identifies the toolchain immediately:

![Decompiled package tree showing anywheresoftware.b4a, b4h.okhttp and b4j.object](/img/rat-b4a.png)

`anywheresoftware.b4a` is the runtime of Basic4Android (B4A). I had already seen it in the fake judiciary apps that circulate in Iran. B4A's obfuscation renames methods to things like `_vvvvvvvv3`, but string constants and the names of framework callbacks survive, and those are enough to navigate by.

## What it can do

| Capability | How it shows up in the code |
|---|---|
| Contacts | Dumps every name and number into one text report |
| SMS | Reads the inbox, receives and sends messages |
| Bank profiling | Recognises banks by SMS sender or text, then extracts account numbers and balances with regexes |
| Device status | Battery, connectivity, SIM operator |
| Screenshots | Captures its own activity as a JPEG and uploads it on command |
| Sound | Mutes five audio streams, or sets them to full volume |
| USSD | Runs any code the operator sends |
| Icon | Changes or hides its launcher icon |

Muting deserves attention: a silent phone does not announce the bank messages that arrive while an account is being emptied.

The USSD handler also shows that commands do not have to come over the internet. It sits in the SMS receiver and replies to the number that sent the command:

```java
sms_receiver._vvvvvvvv5(this._senderaddress, "Executing USSD code...");
sms_receiver._vvvvvvvv7.sendUssdRequest(this._commandparts[1]);
```

(Obfuscated names shortened.)

## Offline mode

This was the part I had not seen before. The operator pushes a phone number through Firebase Cloud Messaging, and the RAT stores it in `offlinemode.txt`:

![Decompiled code writing the phone number to offlinemode.txt and texting a confirmation to it](/img/rat-offline.jpg)

When the phone loses its internet connection, the data is sent to that number by SMS instead. Turning off mobile data does not cut the operator off.

My reading is that the number belongs to another victim whose phone is online. The same malware there reads incoming SMS and forwards it to the server, so the operator never exposes a number of their own. I inferred this from the design; I did not observe it on a live network.

## Crypto apps on the target list

A method called `_check_exchange` compares the installed packages with a hardcoded list. I counted more than 50 names, nearly all Iranian exchanges, plus wallets such as Trust Wallet, TronLink and Atomic Wallet.

Being on the list does not mean an exchange was breached. Android's sandbox stops the RAT from reading another app's private data. It does not need to: if an exchange logs users in with an SMS code alone, whoever reads the SMS can log in.

## Rubika login codes

One function exists only to take over accounts on Rubika, an Iranian messenger. It looks for a message containing the words "code" and "Rubika", then takes the first six digits:

```java
if (str.contains("کد") && str.contains("روبیکا")) {
    Matcher2 = Regex.Matcher2("(\\d{6})", 8, str);
    if (Matcher2.Find()) {
        return Matcher2.Group(1);
    }
    return "Nothing";
}
```

A hijacked account can message everyone who trusts the victim, which is probably how the RAT spreads there.

## What the victim sees

Very little. The app opens a WebView on a public 1980s nostalgia website, and the launcher icon can disappear afterwards.

## If you installed something like this

1. Turn on airplane mode. Because of offline mode, disabling Wi-Fi and data is not enough.
2. Open Settings, then Apps, and uninstall it from there. It may be missing from the launcher but it is still in this list.
3. Check which apps can read your SMS: Settings, then Privacy, Permission manager, SMS. The names vary between phones, and searching Settings for "permission manager" usually finds it. Only your messaging app and a few apps you know should be allowed. Remove the permission from anything else, and uninstall it if you do not recognise it. This also helps when you are not sure which app is the malicious one.
4. From a **different** device, end unknown sessions in your messengers and change your passwords.
5. Call your bank and check recent transactions.

If you run a service, do not let SMS be the only factor. An authenticator app, a passkey or biometric confirmation on a known device breaks this whole attack.
