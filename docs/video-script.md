# Demo video script (target 2:45, hard limit under 3:00)

Spoken target: **under 2:50**, about 400 words at a relaxed 150 words a minute. The word count per section is in brackets; if a section runs long, cut words, not the AWS part.
Upload to YouTube as public or unlisted. **The AWS console section runs from 1:30 to 2:20 and must stay in.** Judges need to see AWS working.

## Before recording

- Three browser profiles (or one normal and two incognito windows), signed in as three demo users with friendly names: **Ishan** (organiser), **Harshita**, **Riya**. Don't use the smoke-test users.
- One fresh group made just before recording, so the screens are clean.
- AWS console tabs open and already on the right pages, region **Asia Pacific (Sydney)**, signed in as an IAM user. Before recording, close anything that shows an account id, access keys or billing, and turn off notifications.
- Zoom the browser to 110–125% so text is readable on YouTube.

## Script

### 0:00–0:15 · Hook  [~35 words]
**Screen:** the landing page with the festive art.
**Say:** "Every December our friends, spread across five cities, try to run Secret Santa on WhatsApp. Someone draws the names and so knows everyone's pairing, and couples end up gifting each other. So we built Secret Santa, Sorted."

### 0:15–0:35 · Create a group  [~45 words]
**Screen (Ishan):** sign in → Create group → name "College Gang 2026", budget ₹800, date 25 Dec → Create → the invite link appears → Copy.
**Say:** "I sign in with my email and create a group: a name, a budget in rupees and an exchange date. I get an invite link to drop in the group chat. That's the only thing I need to send."

### 0:35–0:55 · Friends join and write wishlists  [~45 words]
**Screen (Harshita, then Riya):** open the link → join with a display name → add 2–3 wishlist items and a note → Save. Back on Ishan's group page, the members list shows a ✓ for each wishlist.
**Say:** "Friends open the link, sign in and join. Each writes a private wishlist, and nobody else can read it. As organiser, I can see who has joined and who has written a wishlist, but not what's on it."

### 0:55–1:15 · Off-limits pairs and the draw  [~45 words]
**Screen (Ishan):** Off-limits → pick two people → Add → press **Draw** → status changes to "Drawn".
**Say:** "Two of us are a couple, so I mark them off-limits. Then I press Draw. A Lambda shuffles everyone into one gift circle using cryptographic randomness, and reshuffles if a rule is broken. Even I don't see the result."

### 1:15–1:30 · My match: the reveal  [~30 words + 5 s of voice]
**Screen (Riya):** My match → the giftee's name, their wishlist, the budget and the date → press **🔊 Hear my match** and let about 5 seconds of the voice play ("Ho ho ho! You are the Secret Santa for…"), then talk over the rest.
**Only if gift ideas is live:** press **🎁 Gift ideas** while the voice plays and let the four cards appear; don't add words for it, the cards speak for themselves.
**Say (after the voice):** "Riya sees only who she's gifting, their wishlist, budget and date, and Amazon Polly can read it out. Nobody sees anyone else's pairing. The server never even sends it."

### 1:30–2:20 · AWS console: how it works  [~125 words]
Keep each tab on screen for about 7 seconds and point with the cursor.

1. **CloudFormation → stack `secret-santa` → Resources.**
   "The whole backend is one AWS SAM template, deployed to Sydney as a single CloudFormation stack."
2. **Cognito → user pool → Users.**
   "Amazon Cognito handles sign-in. These are our three users."
3. **API Gateway → HTTP API → Routes**, then click one route to show the **JWT authorizer**.
   "API Gateway exposes every route. A Cognito JWT authorizer checks the token on every route, so a request without one never reaches our code."
4. **Lambda → Functions** (the list).
   "Each route is its own small Lambda in Node.js 22. One calls Amazon Polly for the voice."
   (If gift ideas is live, say instead: "…One calls Polly for the voice, and one calls Amazon Bedrock for gift ideas.")
5. **DynamoDB → table SecretSanta → Explore items**, filtered to our group.
   "Everything lives in one DynamoDB table: the group, members, wishlists and matches. The draw saves every match and locks the group in a single transaction, so it can't run twice."
6. **CloudWatch → log group of RunDrawFunction** → the `draw complete` line.
   "And CloudWatch logs prove the draw happened: three members, one off-limits pair. It logs only counts, never who drew whom."

### 2:20–2:45 · Close  [~55 words]
**Screen:** back to Riya's "My match" screen, then the GitHub repo README.
**Say:** "Secret Santa, Sorted: a fair draw, private wishlists, and no one who knows it all, built on Cognito, API Gateway, Lambda, DynamoDB and Polly, with Amplify hosting. We built it in four days with Claude Code and Claude. The code, a writeup and how the draw stays fair are on GitHub. Happy holidays!"

## Total
About 345 spoken words ≈ 2:18 at 150 words a minute, plus 5 seconds of Polly and pauses for clicking: lands around 2:45. That is close to the 2:50 target, so don't add lines. If a take runs long, cut the voice clip to 3 seconds first, never the AWS section.

## Editing checklist

- [ ] Under 3:00 in the YouTube player
- [ ] AWS console section is visible and readable (1:30–2:20)
- [ ] Polly voice audible in the reveal (record system audio, not only the mic)
- [ ] No account id, access keys, emails of real people or billing on screen
- [ ] Captions on (YouTube auto-captions, checked for "Cognito" and "DynamoDB")
- [ ] Link the GitHub repo in the video description
