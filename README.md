<p>
<a href="art/wood.mjs">
  <picture>
    <source media="(max-width: 640px)" srcset="art/wood-narrow.svg">
    <source media="(prefers-color-scheme: dark)" srcset="art/wood-wide-dark.svg">
    <img width="100%" src="art/wood-wide-light.svg" alt="The Code Not Taken T-T. Two roads part in a yellow wood. The sign at the fork points left to main, and right to the-code-not-taken, where HEAD hangs. A milestone counts the leaves.">
  </picture>
</a>
</p>

I take the code less traveled, then debug why it doesn't compile. T-T

I build things that probably shouldn't exist yet. Pick a hard problem, ship something that works, figure out the rest later.

<sub>Every leaf up there is one contribution from my last year on GitHub. The ones still falling are from this week. <a href="art/wood.mjs">A script</a> redraws the wood every night.</sub>

## Namma Space

<p>
<a href="https://namma-space-lobby.rpk-nammaspace.workers.dev">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="art/namma-space-still.webp">
    <img width="100%" src="art/namma-space.webp" alt="A lobby at IIT Bombay, rebuilt in 3D: stairs up to a wooden door, a curved blue reception desk, a balcony rail. Someone searches for the corridor, a yellow path unrolls across the floor, and the camera walks along it.">
  </picture>
</a>
</p>

**Film a building on your phone. Get back a link where anyone can walk through it.**

That clip is the real viewer, in a lobby at IIT Bombay that I filmed on a phone during the finals. Turning that video into 3D took 46 minutes. You can search the place, follow a path across its floor, lift off the ceiling, or switch on AR and be guided there in person. Behind it are an Android app that coaches you while you film, a 3D pipeline that carries on when its free GPU disappears halfway, and a viewer that needs nothing but a browser.

Built with team ruakpeedkahem at NIT Goa, for the Grand Finale of Techfest 2026-27 at IIT Bombay.

**[Walk around the lobby](https://namma-space-lobby.rpk-nammaspace.workers.dev)** or [see how it works](https://github.com/TheCodeNotTakenT-T/namma-space)

## RailMind

<p>
<a href="https://github.com/TheCodeNotTakenT-T/railmind">
  <picture>
    <source media="(max-width: 640px)" srcset="art/railmind-narrow.svg">
    <source media="(prefers-color-scheme: dark)" srcset="art/railmind-wide-dark.svg">
    <img width="100%" src="art/railmind-wide-light.svg" alt="A map of five Indian rail corridors with 50 trains on them. Train 12301 falls 25 minutes behind at DDU junction and holds up three trains behind it. Four agents answer in turn: Sentinel, Cascade, Resolution and Communication.">
  </picture>
</a>
</p>

**One late train makes others late. RailMind works out which ones, and what to do about it.**

It simulates 50 trains on five Indian corridors. When one falls behind, four AI agents take turns. The first notices, the second works out who gets held up, the third finds three ways out with platform numbers and times, and the fourth drafts the messages to passengers, station staff and crew. The example in the picture comes from one of its own runs.

Built for the FAR AWAY 2026 hackathon.

**[Read the code](https://github.com/TheCodeNotTakenT-T/railmind)**

## KubeInsights

<p>
<a href="https://cyberpaglus-hnt9.onrender.com">
  <picture>
    <source media="(max-width: 640px)" srcset="art/kubeinsights-narrow.svg">
    <source media="(prefers-color-scheme: dark)" srcset="art/kubeinsights-wide-dark.svg">
    <img width="100%" src="art/kubeinsights-wide-light.svg" alt="46 attack paths flow through an example Kubernetes cluster to its databases. 32 of them go through one pod, web-frontend. When that pod is fixed, 14 are left.">
  </picture>
</a>
</p>

**Finds every way into a Kubernetes cluster, and the one fix that closes the most of them.**

It turns a cluster's permissions into a map and traces each route an attacker could take to the databases. Then it takes out every piece in turn to see which one matters most. The picture shows its example cluster, where 32 of the 46 routes go through a single pod. It can also read a live cluster, look up known vulnerabilities and show what changed since the last scan.

Built with team CyberPaglus for Hack2Future 2.0 at IIIT Dharwad.

**[Try it](https://cyberpaglus-hnt9.onrender.com)** (its free server may need a minute to wake up) or [read the code](https://github.com/DSAI-Society-IIIT-Dharwad/CyberPaglus)

## Smaller paths

- **[Nihilist-Penguins](https://github.com/TheCodeNotTakenT-T/Nihilist-Penguins)** turns raw thermal images from the Landsat satellites into temperatures. Made with two teammates for ISRO's Bharatiya Antariksh Hackathon 2026.
- **[gonna-delete-it-anyway](https://github.com/TheCodeNotTakenT-T/gonna-delete-it-anyway)** was pushed in September 2025. It's still there.

## What I build with

<table>
  <tr><td><b>3D and vision</b></td><td>Python, PyTorch, gsplat, COLMAP, Open3D</td></tr>
  <tr><td><b>Web</b></td><td>TypeScript, React, Next.js, Three.js, Tailwind CSS</td></tr>
  <tr><td><b>Behind it</b></td><td>FastAPI, NetworkX, Kubernetes, Supabase</td></tr>
  <tr><td><b>Phones</b></td><td>Kotlin, Jetpack Compose, Camera2, WebXR</td></tr>
  <tr><td><b>Agents</b></td><td>Llama 3.3 on Groq, Vercel AI SDK</td></tr>
</table>

<br>

*Two roads diverged in a yellow wood — I [wrote a script](art/wood.mjs) to take both.*
