# Happy-Learning-Kids-House

DreamyLearn (working name): a bilingual, offline-first learning app for children aged 6–8, guided by Nunu the capybara.

## AI factor

AI does much of the work, and a person decides what children see.

**Design with your own AI tool.** Connect Claude Code or Codex to the Studio and ask, for example, "Find a grade 1 math goal with few lessons and make one lesson for it". The tool finds the goal, writes the lesson in English and Vietnamese and sends it to the inbox. A person reads every text, an admin publishes, and a child plays it.

![Connecting an AI tool, its lesson in the inbox, all texts with the right answers, publishing, and a child playing the lesson on a phone](docs/readme-media/design-with-ai.gif)

**A person has the last word.** AI tools can also propose coloring pictures, crayons, scenes, levels and ideas. Each one is accepted as a draft or declined with a reason, which the tool reads to do better next time.

![A coloring picture accepted as a hidden draft, a scene with a party hat declined with a reason, and the reason in the maker's inbox](docs/readme-media/review-ai-work.gif)

*Both recordings show the real app. A small test program takes the place of the AI tool: it signs in and uses the same tools.*

- **An open door with a guard.** Tools connect through [MCP](https://modelcontextprotocol.io), an open standard: Claude Code and Codex by signing in, others with a guest key ([guide](docs/03-content/designing-with-ai.md)). There is no tool to publish or delete, the database login of AI tools cannot open family data, and one switch ends all access at once. [50 ways to cheat](docs/05-policies/ai-access-security.md#attack-list) are written down, each with a test.
- **AI pictures, finished by hand.** Nunu, the islands and the lesson pictures began as AI prompts; each was cropped and reviewed by a person, and every prompt is logged ([art README](content/art/README.md)).
- **Built with AI agents.** One developer works with Claude, Gemini and Codex under shared rules ([AGENTS.md](AGENTS.md)) and reusable skills.
- **No child data for AI.** AI sees lesson content only, never anything about a child or a family.
- **Planned:** AI inside the Studio, for people without their own tool, and AI voices. The server is prepared for both, but no provider is connected yet.

## Highlights

![The world map: Nunu stands on the Language island, and a bar offers the next lesson](docs/readme-media/world-map.webp)

![Nunu the capybara, the guide](docs/readme-media/nunu.webp)

![A lesson in the forest: Nunu with a flower crown claps after a right answer, next to a card with three letters](docs/readme-media/lesson-player.webp)

![Language Island with the Tiếng Việt path chosen: lessons for letters and rhymes](docs/readme-media/tieng-viet-path.webp)

![Parent dashboard: finished lessons, stars, minutes per day and week, the learning path and skills](docs/readme-media/parent-dashboard.webp)

![The Studio: editing a question in two languages while the lesson plays next to it](docs/readme-media/studio-editor.webp)

![The scene maker: a bird is moved, Nunu gets a party hat, a right answer is celebrated, then the scene on a phone](docs/readme-media/scene-maker.gif)

![A question to sort into groups: the cat is with the animals, the bread with the food, egg and bird are waiting](docs/readme-media/sort-into-groups.webp)

![The Studio: choosing one of nine question formats, each with a picture and a sentence](docs/readme-media/question-formats.webp)

![The Studio: a new lesson says what it teaches, a subject or a language](docs/readme-media/new-lesson.webp)

- **World map → island → lesson.** Children tap the islands on the map, and lessons are stones on a winding path; one bar always offers the next lesson. Language and Math islands in the free MVP; 83 lessons, most of them for grade 1 (letters, words, sounds, numbers to 100, shapes, measuring, clocks and days), with original watercolor pictures and exactly drawn shapes, rulers and clocks; short lessons (≤ 5 minutes) with nine question formats: tap one or several answers, listen, match, put in order, sort into groups, fill in the blank with words, letters or numbers, count, and type a short answer. Children can also answer in their own words, which are never saved. All answers fit on the screen, and the next lesson is one tap away.
- **Lively lessons, calm thinking.** Language lessons play in a forest and Math lessons under water, and Nunu dresses for the place. While the child thinks, nothing moves; Nunu thinks along, cheers after a wrong answer, and after a right one the whole scene celebrates for about four seconds. Works offline, and stays still for families who switch movement off.
- **Scene maker.** In the Studio, an admin builds the place where a lesson plays: background, friends, Nunu's outfit and the celebration. The real kids app shows every change at once on computer, tablet and phone. Before publishing, it checks that nothing hides behind the question; every earlier version can come back.
- **Art corner.** From a raft on the map, a child draws freely or colors a picture with a waxy crayon, with undo and zoom, also offline. Color goes exactly where the hand goes; nothing snaps, fills or corrects. Drawings stay on the device; the parent sees only minutes and how many.
- **English and Vietnamese.** English is the default; every screen is bilingual. Language Island has two paths: English, and Tiếng Việt with 24 reading lessons from the first letters to short texts. A lesson that teaches a language speaks only that language, so the question and its answers always match; Math follows the child's language.
- **Offline-first.** Lessons are downloaded packs; progress is saved on the device first and synced when a connection exists. Gameplay never waits on the network.
- **Aligned to real curricula.** Lessons are tagged to Vietnam GDPT 2018 (Math and Tiếng Việt) and Cambridge Pre A1 Starters (English) so parents can see progress per skill.
- **Calm and safe for children.** No ads, no trackers, no external links in the kids area, no streak pressure or leaderboards; a parent gate protects the parent area.
- **Opened by an adult, for as long as they choose.** A child never signs in. A parent opens the app for a day, a week, a month or until a date, on their own device or on the child's with a QR code; afterwards Nunu kindly waits for the grown-up, and progress is kept. Without an account, two sample lessons are open.
- **Paths made by the adult.** A parent picks lessons from any subject, puts them in order and gives the path to a child, who finds it at the little boat on the map. It also works offline.
- **Parent area.** Accounts with kid profiles (no child email), a PIN to switch profiles and progress sync. A progress dashboard shows minutes played per day and over four weeks, added up over all devices, lessons, stars and skills by curriculum, and for each lesson the time it took and how many answers were right the first time; settings cover the app language, a daily play time limit (a calm "see you tomorrow" screen, never mid-activity), downloading all family data and deleting the account. Children earn four milestone stickers, shown at the end of a lesson even offline, with no streaks or rankings.
- **Studio for authors.** Home shows what needs doing. A new lesson starts with one question, "What does this lesson teach?", and offers only the levels that fit. A new question starts with a picture of its format. The editor shows one activity at a time with English and Vietnamese side by side, says in plain sentences what is still missing, and plays the lesson live next to the form, exactly as a child sees it. A second person reviews and publishes; every published version is kept. Pictures and voices have their own libraries, and a scan becomes a clean coloring picture for the Art corner.

## See it work

Key moments from the running app, with made-up families and seed lessons.

**A right answer.** Nunu jumps and claps, leaves fall and the bird flies in the forest; fish and bubbles rise in the sea. Then it is quiet again for the next question.

![Two right answers: Nunu jumps in the forest while leaves fall, then under water while fish swim by](docs/readme-media/lesson.gif)

**The Art corner.** From the raft on the map to a picture, crayons, undo and the child's own drawings.

![Coloring a fish with orange, blue and yellow crayons, taking a stroke back and finding the drawing again under My drawings](docs/readme-media/art-corner.gif)

**Parent and child on separate devices.** The parent opens the child's tablet with a one-time code, sees the stars arrive, ends access and opens it again.

![Parent's phone next to the child's tablet: opening the tablet with a code, playing a lesson, stars reaching the parent, ending access and opening it again](docs/readme-media/two-devices.gif)

**A path from the parent.** The parent chooses and orders three lessons, the child finds them at the boat and plays the first one, and the parent sees "1 of 3 lessons".

![Making a learning path, giving it to a child, the boat on the child's map, the path, the end of a lesson and the parent's progress page](docs/readme-media/learning-path.gif)

**One family on one device.** Sign up, add a child, play a Language and a Math lesson, earn stickers, switch to Vietnamese and check progress.

![Family journey on a desktop: adding a child, playing two lessons, stickers, Vietnamese and the parent dashboard](docs/readme-media/family-journey-desktop.gif)

**The same journey on a phone.**

![Family journey on a phone: adding a child, a lesson, the island map, stickers, Vietnamese and the parent dashboard](docs/readme-media/family-journey-phone.gif)

**The Studio.** An author drafts a new version, sees every change in the live preview and what is missing, and sends it; a second person publishes it.

![The Studio: finding a lesson, editing it in two languages with a live preview, fixing a missing text, review and publishing](docs/readme-media/admin-studio.gif)

## Documentation

- 📚 Documentation: [docs/README.md](docs/README.md)
- 🤖 Rules for AI agents: [AGENTS.md](AGENTS.md)
