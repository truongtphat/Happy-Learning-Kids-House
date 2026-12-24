---
category: content
title: "Text-to-speech options (research)"
status: draft
updated: 2026-12-23
related:
  - 03-content/audio-and-voices.md
  - 03-content/lesson-pack-format.md
  - 05-policies/security.md
---

# Text-to-speech options (research)

**For the user's review; no provider is chosen.** Free sources of Vietnamese and English speech, checked on 2026-12-23. Prices and terms change: check them again before signing up. How voices work in the app is in [audio & voices](audio-and-voices.md).

## Recommendation
1. **Azure Speech, free tier (F0)** first: both languages, and English child voices.
2. **VieNeu-TTS v3 Turbo** as the alternative without an account: it runs on our own computer.
3. Decide **by ear**, with the [listening test](#listening-test-proposed). Nobody has listened to these voices for this project yet.

## How much we need
The 83 lessons hold about **34,000 characters** of unique text: about 18,500 English or plain (letters, numbers) and 15,800 Vietnamese. This counts all lesson text for one voice per language, so it is a rough guide: not all of it is spoken, but the API makes repeated sentences again for each lesson. Even several voices should fit in one free month.

## Options
| Source | Free amount | Vietnamese | English | Watch out for |
|---|---|---|---|---|
| [Azure Speech F0](https://azure.microsoft.com/en-us/pricing/details/speech/) | 500,000 characters a month | [HoaiMy (female), NamMinh (male)](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=tts); HD voices exist, but free use of them is unconfirmed | US and UK, with child voices Ana (US) and Maisie (UK) | [20 requests a minute, no batch jobs](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/speech-services-quotas-and-limits) |
| [Google Cloud](https://cloud.google.com/text-to-speech/pricing) | Per month: 4 million (Standard, WaveNet), 1 million (Neural2, Chirp 3 HD) | [4 Standard, 4 WaveNet, 2 Neural2, 30 Chirp 3 HD](https://docs.cloud.google.com/text-to-speech/docs/list-voices-and-types) | US; UK is listed but was not fully checked | Billing must be on, and use above the free amount is **charged automatically** |
| [VieNeu-TTS v3 Turbo](https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo) | Unlimited, on our computer (no graphics card needed) | Main language, 20+ voices | Yes, also mixed with Vietnamese | Apache 2.0; commercial use of the audio is allowed; training data is not disclosed. Voices differ between versions, so pin one |
| [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) | Unlimited, on our computer | None | [20 US and 8 UK voices](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md) | English only; Apache 2.0 |

## Not recommended
| Source | Why |
|---|---|
| [edge-tts](https://github.com/rany2/edge-tts) | Unofficial use of a Microsoft Edge service; [commercial rights are unclear](https://learn.microsoft.com/answers/a/12839267) and it can stop working |
| [VietTTS](https://pypi.org/project/viet-tts/) | The voice models are for non-commercial use only |
| [Viettel AI](https://viettelai.vn/en) | 50,000 free characters for a new account: a trial only |
| [Piper](https://huggingface.co/rhasspy/piper-voices/tree/main/vi/vi_VN) | Has three Vietnamese voices, but the licenses of their recordings could not be confirmed |
| FPT.AI, Zalo AI | No current free amount found |

## Not confirmed yet
- Azure's and Google's terms on **storing the audio and shipping it inside an app**. Read them before publishing any file.
- Whether a payment card is needed to sign up.
- Whether we must say that a voice is AI-made. Microsoft recommends it; our voice catalog already labels voices as "AI".

## How it fits the app
- Speech is made once, before publishing, and stored with the lesson. It works offline and costs nothing per play.
- Only lesson text goes to the provider, never data about a child.
- Keys live only in the git-ignored `.env` or on the server ([security](../05-policies/security.md)).

**Built:** `ITextToSpeech`, the planner and the generator in the API (`Features/Tts`).

**Missing:**
1. The connection to the chosen provider (today: `UnconfiguredTextToSpeech`).
2. Audio conversion: Opus, and AAC for old iPhones (today: `PassthroughAudioEncoder` changes nothing).
3. A script for the seed lessons in `content/seed`, which do not go through the API. It should make each repeated sentence only once.
4. A person who listens to the result before it is published.

## Listening test (proposed)
About 20 phrases, side by side on one page, from Azure, Google and VieNeu. The user picks the voices; then the integration is planned.

| Group | Examples | Listen for |
|---|---|---|
| Vietnamese letters | b, c, đ, ơ, ư | "b" read as "bờ", not as an English letter |
| Vietnamese tones | ma, má, mà, mả, mã, mạ | six clearly different words |
| English letters and words | B, V, cat, three | clear for a learner; one accent |
| Numbers | 5, 15, 21, 100 | read in the right language ("hai mươi mốt") |
| Questions | "Con nghe thấy chữ nào?", "Which one is the cat?" | warm, calm, not too fast |
| Mixed | "Từ nào là 'apple'?" | the English word inside a Vietnamese sentence |

VieNeu can be tested without an account (its model is downloaded, outside the project). For Azure and Google the user creates the accounts.

## For the user to decide
1. Run the listening test, and with which sources?
2. After it: which voices, and may the result be used before a human voice is recorded?
