# What can a stranger do to a child in this game?

Read from the code as that stranger, 27 December 2026. "Stranger" also means somebody who writes a program of their own instead of using the page.
Since 28 December 2026, evening, the owner has the open world switched on: everybody meets everybody, and "Multiplayer" is what one begins with. "Singleplayer" is one tap on the start page and in the menu.

**In short:** a child meets strangers who are within 1.5 km in the game, unless "Singleplayer" is chosen or they are in a room of their own. Nobody can write or
speak to the child or send pictures, and the game tells nobody a name, an age or an address. Nobody watches, and nobody can be reported.

## How it begins, and what the owner would switch on

| | from the start | the other setting would mean |
|---|---|---|
| **Open world** (`WORLD` in `server/wrangler.jsonc`) | `yes`: everybody meets everybody within 1.5 km, planes within 3 km. Points 2, 3, 5 and 7 below come from any stranger | `no`: only rooms by link or code; the page offers nothing else |
| **The whole server** (`OPEN`, same place) | `yes`, once it is brought out | `no`: closed at once, everybody plays on alone. Tried on this machine with four players inside: all were out after 1.4 seconds |
| **Who may ride with you** (each player) | Friends, that is people of the same room | Anyone: strangers may sit down behind the child, the child may sit with them, and taxi rides with strangers are offered |

## What is prevented

- **Meeting anybody unasked.** Nobody is seen before going in from the start page, where "Multiplayer" and "Singleplayer" stand with a line that says what others see.
- **Talking.** There is no text, voice or picture, only 38 ready-made phrases and 8 gestures. Only their numbers travel, so no other words fit through.
- **Rude names.** A name is put together from two lists and a number. All pairs were looked through in English and Thai. Room codes have no vowels.
- **Finding out who it is.** The game asks for no name, age or place and passes on none. The server keeps no list of players. It uses the internet
  address only to count connections, and other players never get it.
- **Popping up behind a child.** "Ask to come" exists only among people of one room, and the other one is asked. "No" comes first, no answer is a no,
  and after a no there is quiet for four minutes, then longer.
- **Being found from afar.** In an open world, strangers further away than they can be drawn are told nothing at all, not even roughly.
- **Keeping somebody on a seat.** A passenger can get off at any speed.
- **Hurting or undressing a figure.** Nobody is run over, pushes are weak, and whatever is sent, a dressed figure comes out; the least is swimwear.
- **Pestering and flooding.** One question in ten seconds from each person. Too many messages and the server hangs up.

What a child can do: "Hide" beside a name (both vanish for each other), "Hear what others say" off, "Leave the room", "Singleplayer".

## How far "Hide" goes

It is remembered on the device: a new name, a new tab or another day do not get round it, in any room. For this each device has a random number that
only the server is told and that it forgets with the connection. What is kept is a mark made of both numbers, from which nobody can read who it was.
**It is got round** by another device or browser, a private window, clearing the browser's memory, or a program that makes up a new number. Hiding by
internet address would reach further, but it would also hide brothers and sisters, a whole class or a mobile network, so it is not done. Better in that
case: leave the room and make a new one. The last 64 are remembered; "Show everybody again" forgets them all.

## What is not prevented

1. **Real places.** The streets are real. A child who plays round their own house or school shows where that is. This is the most serious point.
   The page says so on the start page and under "Together", but cannot stop it.
2. **Following on foot or by map.** People of one room see each other on the map wherever they are. Nobody is put beside the child without a yes, but
   somebody can still go to the same place by themselves. In an open world this holds for strangers within 1.5 km.
3. **Pretending to be a friend.** Names are not unique. "Friend" only means: has the link of this room.
4. **A link that is passed on.** Whoever has it can come in. Two people can be alone in a room, nobody can be put out by others, nobody else sees it.
5. **Luring inside the game.** "Follow me!", "Hop on!" and "Dance with me!" are harmless words, but anybody can use them.
6. **Secret signs.** With much patience, digits can be passed on by changing the number in a name, or drawn by walking. It cannot be ruled out.
7. **Watching and standing in the way.** With the map open one has no figure, but the list "Near you" shows such a person. Parked vehicles of others can
   shut in somebody on foot; "Hide" or a jump on the map helps.
8. **Spoiling it for all.** Some sixty connections fill the server, and one address can use up the day's share. Then everybody plays alone.
9. **No supervision.** There is no moderator, no button to report somebody and no record afterwards. "Singleplayer" has no lock for parents.

## Before it is public

Rules for children's services differ from country to country. Somebody who knows them should look at this first. The Thai sentences should be read by
somebody who speaks Thai.

**For parents, in one sentence:** play together with children the first time, do not play round your own home, and give the link only to people you know.
