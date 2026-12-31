// Guides in English. Not translations: each has its own topic, prompts, tests and pictures, for people who search in English.
import { Block } from "../docs/parts";
import type { ReactNode } from "react";
import { out, Table, to, type Guide } from "./parts";

// A short name in a table stays on one line; the table lets every link break anywhere.
const Name = ({ children }: { children: ReactNode }) => <span className="whitespace-nowrap">{children}</span>;

// Tried on 2026-12-31 with Claude Code 2.1.358 on Windows: both prompts below, the script prompt three times with and without its rules, Remotion and
// HyperFrames. Read that day: support.claude.com 8241126, hyperframes.heygen.com/guides/mcp, the README of video-use, capcut.com/tools/capcut-x-codex,
// Meta's ad guide for reels, about.instagram.com/features/reels, creators.instagram.com on AI labels.
const reels: Guide = {
  slug: "claude-reels",
  title: "How to make Instagram reels with Claude: prompts, editing and skills",
  description: "Prompts that write a reel script, make a finished vertical video and cut a clip you filmed, with the results we got. Plus which Claude skill to install, and whether CapCut connects.",
  updated: "December 31, 2026",
  body: (
    <>
      <p>
        Claude Code made the reel below from one prompt. It drew the plant, the light and the water in code, with no stock clips and no edits by hand. The prompt is on this page, ready to copy.
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element -- one small local picture */}
      <img src="/shots/reel-plant-strip.webp" alt="Five scenes of the houseplant reel Claude made" width={1848} height={640} className="h-auto w-full" />
      <Table
        head={["You want to", "Use", "Cost"]}
        rows={[
          ["Write a script", "Claude chat", "Free plan"],
          ["Turn an idea into a video", "Claude Code", "Paid plan"],
          ["Cut and caption a clip you filmed", "Claude Code", "Paid plan"],
          ["Make a video without installing anything", "Claude chat with the HyperFrames connector", "Free credits once, then paid"],
        ]}
      />
      <p>Claude on its own can&apos;t make footage of real people or places. For that, film it yourself and let Claude edit.</p>

      <h2>Make a video from a prompt</h2>
      <p>Open Claude Code in an empty folder and paste this.</p>
      <Block label="Video prompt">{`Make a 15-second vertical video for Instagram Reels. 1080x1920, 30 frames per second, MP4 (H.264).

Topic: 3 things to check when a houseplant droops
1. Feel the soil before you water
2. Move it closer to the window
3. Use a pot with a drainage hole

Picture:
- One potted plant is the star from the first frame to the last. It never leaves the screen. Move the camera around it so each scene flows into the next.
- It starts drooping. After each tip it recovers a little, and at the end it stands up straight.
- For 1, show a fingertip pressing into the soil and the dry soil turning dark. For 2, show the pot moving into the window light and the shadows shifting. For 3, show water running out of the bottom of the pot into the saucer.
- No flat icons. Draw real light, soft shadows, light shining through the leaves, and the clay of the pot.
- A bright room on a clear morning, greens and one warm clay color only.

Motion:
- The first leaf moves within half a second. Never hold a still picture for more than one second.
- Every movement starts slowly and comes to rest softly. No bouncing and no shaking.

Text:
- Use the Inter font in two weights only. Two lines at most on screen. The largest line fills up to 80% of the width.
- Keep the top 14%, the bottom 35% and 6% on each side free of text. Instagram's buttons cover them.
- Don't add numbers or sentences I didn't give you.

When it's done, save one picture every half second, look at them yourself, and fix anything that looks odd, text that overlaps, and parts where nothing moves. Do that three times, then save it as reel.mp4.`}</Block>
      <video src="/shots/reel-plant.mp4" poster="/shots/reel-plant.webp" width={480} height={854} controls muted playsInline preload="none" className="h-auto w-70 max-w-full" aria-label="The houseplant reel Claude made, 15 seconds, no sound" />
      <p>One run on Windows with the Opus model, 21 minutes, on December 31, 2026. Claude looked at its own frames three times. It found leaves passing through the hand and a pot rim that looked chipped, and fixed both before it saved the file.</p>
      <p>Claude Code asks before it installs the tools it needs. In our test it installed them inside that folder only.</p>

      <h2>Use the prompt for your own topic</h2>
      <p>Keep the lines about motion, text and checking. Change these three.</p>
      <Table
        head={["Line", "Houseplant", "Cleaning white sneakers"]}
        rows={[
          ["The star", "One potted plant", "One pair of white sneakers"],
          ["How it changes", "Drooping, then upright", "Muddy, then clean"],
          ["What each tip looks like", "A fingertip presses into the soil", "Laces slide out, a brush lifts the mud"],
        ]}
      />
      <p>
        A video takes a lot of your usage limit. Ask for &quot;four still pictures of the main scenes first&quot; and settle the look before you ask for the video.
      </p>

      <h2>Write the script first</h2>
      <Block label="Script prompt">{`Write a 30-second reel script about [how to save a drooping houseplant].
The viewer is [someone with their first houseplant].
Use a table with the columns: seconds, picture, voice, on-screen text.
Keep the voice under 75 words in total and each on-screen text under 5 words.
Show the problem in the first 3 seconds.
Only use shots I can film at home with one phone.
Don't use numbers or claims I didn't give you. Write [check this] where one is needed.`}</Block>
      <p>
        The last line matters. We also asked three times for just &quot;a 30-second reel script about how to save a drooping houseplant&quot;. One script said to test the soil &quot;two inches down&quot; and another promised a comeback &quot;two days later&quot;. Nobody had given Claude those numbers. With the prompt above, none of three scripts had a made-up number.
      </p>
      <p>
        It is not a fact check. One of the three still added its own advice to trim dead leaves, so read the script before you film.
      </p>

      <h2>Edit a clip you filmed</h2>
      <p>
        Put your clip in a new folder as <code>talk.mp4</code> and open Claude Code there. You don&apos;t need a script: Whisper, a free speech-to-text model, writes down what you say on your own computer.
      </p>
      <Block label="Editing prompt">{`talk.mp4 in this folder is a video I filmed with my phone held sideways. Edit it into an Instagram reel and save it as reel.mp4. Don't change talk.mp4.
If ffmpeg or Whisper is missing, install both with npm inside this folder: ffmpeg-static, and @huggingface/transformers for Whisper. Don't upload my video anywhere.

1. Write down what I say with the time of every word. Use Whisper on this computer.
2. Where I say a sentence twice, or stop and start again, keep only the last good take.
3. Shorten every pause longer than 0.6 seconds to 0.3 seconds. Never cut into a word.
4. Crop to 1080x1920. Look at a few frames first and keep me in the middle.
5. Add English captions, one line at a time, up to 24 characters, in time with my voice. Keep them out of the top 14%, the bottom 35% and 6% on each side.

When it's done, run Whisper on reel.mp4 again and compare it with the captions. Then save one picture per caption, look at them, and fix anything that is cut off or covers my face. Tell me what you cut.`}</Block>
      <p>Our 32-second test clip came out at 15 seconds. The line we got wrong on purpose (&quot;Second, um, move it to, no wait&quot;) was gone, the speaker moved from the left side to the middle, and all 12 captions sat inside the free area. Whisper heard the same words in the finished reel as in the captions.</p>
      <p>
        Our clip was a drawing with a computer voice and a low hiss. Music, traffic or a second person talking is harder for Whisper, so play your reel to the end before you post it.
      </p>

      <h2>Which Claude skill should you install?</h2>
      <p>You don&apos;t need a skill for the two prompts above. A skill helps when you make videos often.</p>
      <Table
        head={["Skill", "Good for", "Needs"]}
        rows={[
          [<Name key="h">{out("https://github.com/heygen-com/hyperframes", "HyperFrames")}</Name>, "Titles, captions, motion graphics", "Node.js 22.19 or newer, FFmpeg"],
          [<Name key="r">{out("https://www.remotion.dev/docs/ai/claude-code", "Remotion")}</Name>, "Videos you will change and render again", "Node.js"],
          [<Name key="v">{out("https://github.com/browser-use/video-use", "video-use")}</Name>, "Long talking clips with many retakes", "Python, FFmpeg and an ElevenLabs key"],
        ]}
      />
      <p>
        All three are free to install. Remotion needs {out("https://www.remotion.dev/docs/license/pricing", "a paid license")} in companies of more than 3 people.
      </p>
      <p>We made this reel with HyperFrames and the Sonnet model. It took 7 minutes, plus one minute to save the file.</p>
      <video src="/shots/reel-forgive.mp4" poster="/shots/reel-forgive.webp" width={480} height={854} controls muted playsInline preload="none" className="h-auto w-70 max-w-full" aria-label="The reel about three easy plants made with HyperFrames, 12 seconds, no sound" />
      <Block label="HyperFrames setup">{`npx hyperframes init my-video
cd my-video
npx skills add heygen-com/hyperframes`}</Block>
      <Block label="Prompt for the reel above">{`Using /hyperframes, make a 12-second vertical reel (1080x1920) with no photos and no voice.

Title: 3 plants that forgive you
1. Snake plant
2. Pothos
3. ZZ plant

Draw each plant so I can tell them apart by the leaves. One plant per scene, and each scene grows out of the one before it. Deep green background, cream letters, one accent color.
Keep the top 14%, the bottom 35% and 6% on each side free of text.
Don't add facts I didn't give you.

When it's done, save one picture per second, look at them, and fix what looks odd. Then render it to reel.mp4.`}</Block>
      <p>
        HyperFrames stops before it saves the MP4 if FFmpeg is missing. Install it with <code>winget install --id Gyan.FFmpeg -e</code> on Windows or <code>brew install ffmpeg</code> on a Mac.
      </p>
      <p>
        HyperFrames counts how it is used, and its skill asks Claude to send HeyGen a short report after each video. <code>npx hyperframes telemetry disable</code> turns both off.
      </p>
      <p>We gave Remotion a prompt like the houseplant one, about coffee, and the result was just as good. Its setup:</p>
      <Block label="Remotion">{`npx create-video@latest --yes --blank my-video
cd my-video
npx remotion skills add`}</Block>
      <p>
        Then run <code>claude</code> in that folder. video-use sends your sound to ElevenLabs to write it down, so skip it for private recordings. We read its page and did not run it.
      </p>
      <p>A skill is a set of instructions that Claude follows with your permissions. Look at who made it before you install one.</p>

      <h2>Make a video in the Claude chat</h2>
      <ol>
        <li>{out("https://claude.ai/directory/275b944b-60a0-4f0d-9e55-0c0e5927a5c7", "Open the HyperFrames connector in Claude")} and choose <strong>Connect</strong>.</li>
        <li>Sign in with a HeyGen account.</li>
        <li>In a new chat, say &quot;Use HyperFrames to make a 15-second vertical video about&quot; and your topic.</li>
        <li>When it is ready, say &quot;Send me the MP4 download link&quot;.</li>
      </ol>
      <p>
        HeyGen makes the video on its own servers, and a free account gets credits only once. These steps come from {out("https://hyperframes.heygen.com/guides/mcp", "HeyGen's guide")}. We have not tried them.
      </p>

      <h2>Does Claude work with CapCut?</h2>
      <p>
        Not officially, as of December 31, 2026. CapCut&apos;s {out("https://www.capcut.com/tools/capcut-x-codex", "own plugin")} is for ChatGPT and Codex. Make the video with Claude, then open the MP4 in CapCut to finish it.
      </p>
      <p>
        The CapCut servers you find in search are made by other people, and some change your project files. Copy your project first and {to("/check", "check the server")} before you add it.
      </p>

      <h2>Before you post</h2>
      <ul>
        <li>
          <strong>Text position:</strong> keep the top 14%, the bottom 35% and 6% on each side clear. Meta gives these numbers in its {out("https://www.facebook.com/business/ads-guide/update/video/instagram-reels", "guide for reels ads")}.
        </li>
        <li>
          <strong>Length:</strong> Instagram doesn&apos;t recommend {out("https://about.instagram.com/features/reels", "reels over 3 minutes")} to people who don&apos;t follow you.
        </li>
        <li>
          <strong>AI label:</strong> video, pictures or sound that look or sound real need one. Since December 2, 2026, Instagram {out("https://creators.instagram.com/blog/evolving-our-approach-to-labeling-ai-generated-content", "stops recommending them without a label")}. Clearly drawn or animated videos don&apos;t need it.
        </li>
        <li>
          <strong>Sound:</strong> our prompts make a silent video. Add music in Instagram when you post.
        </li>
      </ul>

      <h2>When something goes wrong</h2>
      <Table
        head={["What you see", "What to say or do"]}
        rows={[
          ["Claude says ffmpeg or Python is missing", "Say \"install ffmpeg-static with npm inside this folder and use that\". Ours stopped here until the prompt said it."],
          ["Claude stops and asks for permission", "Read the command, allow it, then say \"go on\"."],
          ["The video looks flat", "Add one object that stays on screen, what changes in each scene, and the line about light and shadows."],
          ["Text is cut off or under a button", "Give the second: \"at 0:07 the text is cut off, look at the picture and fix it\"."],
          ["A caption comes too early or too late", "Say \"move caption 3 half a second later\"."],
          ["A good sentence was cut out", "Say \"list every cut with its time and put back the one at 0:12\"."],
          ["Instagram won't take the file", "Say \"save it again as MP4, H.264, AAC sound, 30 frames per second\"."],
        ]}
      />

      <h2>What we did not test</h2>
      <p>We did not upload these videos to Instagram, edit a real phone recording, or use a Mac. Don&apos;t use other people&apos;s clips or music without permission.</p>
    </>
  ),
};

export const EN_GUIDES: Guide[] = [reels];
