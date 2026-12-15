# Contributing · المشاركة في بُستان النَّسيم

تقدر تبدأ من [الدليل العربي](README.ar.md) أو [برومبتات التعديل](prompts/extensions.md). اعمل **Fork** للمستودع، ثم نزّل نسختك وأنشئ فرعًا للتعديل. جرّب `npm test` بعد التغيير. إذا عدّلت المشهد، التقط صورتين من نفس المكان قبل التعديل وبعده. افتح طلب دمج يشرح التغيير وطريقة تجربته. نرحّب بالشرح بالعربي أو الإنجليزي.

## Start with one change

Fork the project on GitHub, clone your fork, then run these commands from its root with Node.js 24.

```sh
git switch -c garden/entrance-sign
npm ci
npm start
```

Visit [the local preview](http://127.0.0.1:4173/). For a first change, try the [entrance lettering exercise](prompts/extensions.md). Edit the source, run `npm run build` in a second terminal, then refresh. Stop the preview with Ctrl+C.

## Review your change

- Run `npm test`. With Chrome installed, `npm run test:browser` also tests the offline file with HTTP requests blocked, opens the mixer and visits the fountain on desktop and an emulated phone.
- Use **Explore & record** to return to the same viewpoint. Compare the entrance, fountain edge and upper gallery for lighting changes. For motion, walk the route in both directions and check for flicker.
- Check a narrow screen for menu changes. If you change touch controls, try moving and looking together on a phone. For audio changes, test a fresh mix using **Reset** and make a short recording.
- If you move a staircase, update [navigation.js](navigation.js). For major geometry or sun direction changes, see the [bake guide](gi-bake/README.md). Keep the normal build usable with the checked-in assets.

## Share the result

Run `git status --short` and stage the relevant source files. For the lettering example, use `git add banners.js`. Review `git diff --cached` before committing. Keep personal paths, credentials, recordings, dependency folders and generated HTML out of commits. Document the source and license of new assets in [THIRD_PARTY.md](THIRD_PARTY.md).

Push your branch to your fork and open a pull request against `main`. Describe what changed, the easiest way to see or hear it, the checks you ran, and any trade-offs. Matching screenshots help with visual changes. This repository has no automatic publishing step.
