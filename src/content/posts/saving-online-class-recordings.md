---
title: Saving online class recordings before they disappear
description: BigBlueButton and Adobe Connect do not store a class as one video. Two tools that put the pieces back together for offline viewing.
date: 2027-01-01T10:00:00Z
ai: I made these projects with help from AI (Claude), including most of the code and this write-up.
---

Recordings of online classes tend to sit on a server you do not control. They go away when the term ends, and they are hard to watch on a slow connection. There is often no download button, because there is no video file to download.

Both BigBlueButton and Adobe Connect store a class as separate pieces with timestamps, and the player puts them together while you watch. I made a tool for each.

## BigBlueButton

![The downloader's Persian interface, after a finished download](/img/bbb-app.png)

A BigBlueButton recording is a folder of slide images, webcam and screen share videos, and XML files that say what happened when. [bbb-downloader](https://github.com/SafaSafari/bbb-downloader) takes the playback link and saves all of it, with a player that opens in the browser:

![The offline player with a slide, a webcam and the chat](/img/bbb-player.png)

The player needs neither the internet nor the program. Slides, annotations, screen share and chat follow the audio. This also keeps the slides sharp, which re-encoding them as video would not.

For phones, it can also make an MP4 with the chat and webcam at the side.

## Adobe Connect

This one starts from the recording's ZIP file. Inside are FLV files, one for each microphone and each screen share, and the slides, chat and attendees are hidden in data tags of other FLV files and XML.

![A frame of the rebuilt video, with a slide, attendees and chat](/img/adobe-connect-output.png)

[adobe-connect-reconstruct](https://github.com/SafaSafari/adobe-connect-reconstruct) reads those, places every microphone at the right moment, works out which PDF page was on screen, and renders one video. You supply the PDFs yourself. The default output runs at 2× speed, and one option turns that off.

It does not handle whiteboards, polls or webcam video.

## Bugs I found while publishing

Before publishing I ran both tools on made-up classes, which are also what the screenshots show. That turned up four problems:

- **The Adobe Connect video ended early.** It stopped with the last microphone, so a silent ending was lost.
- **The MP4 export could hang.** Slides and screen share had different colour tags, and ffmpeg restarted its filters when they changed.
- **The downloader accepted any certificate.** Many BigBlueButton servers have broken ones, so it ignored them everywhere, even when it downloaded ffmpeg. Now only the recording's own server gets that exception.
- **A server could choose where files were written.** A slide path with `../` in it could leave the download folder. Such paths are now rejected.

The last two are easy to miss in a tool you only run on a server you trust.

## Before you share a recording

These tools work with recordings you can already open. They do not get around logins.

A class recording contains the voices, names and messages of everyone in it. Keeping a copy to study from is different from posting it in a channel, so ask first.
