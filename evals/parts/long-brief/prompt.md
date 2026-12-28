---
tags: [parts, compaction]
max_turns: 150
timeout_seconds: 1800
allowed_tools: [Read, Glob, Grep, Agent, Write, Edit, Bash]
---

I'm carrying chairs until tonight, so please get Saturday's choir day ready from this. It is long, because I'm typing up everything I have.

scans/ has the 18 registration forms, one per choir. Go through them in order with the Read tool, one at a time. The scanner filled them with junk, but every form has one line that starts with "arrival" and one that starts with "singers", and I need both.

This is my own list. The number in front is the number of the form, then come the choir, who speaks for them, their phone, the hall where they warm up and the two songs they sing.

- 01, Harbour Lights, Renske Dahl, 555 0142, hall 2, "The Grey Gull" and "Haul Away, Marie"
- 02, Old Mill Singers, Gavin Petrescu, 555 0117, hall 3, "Millstone Morning" and "Three Loaves"
- 03, Fenland Voices, Moira Achterberg, 555 0163, hall 1, "Reed and River" and "Slow Water"
- 04, Low Notes, Dario Winslade, 555 0129, hall 4, "Down in the Cellar" and "Oak"
- 05, Marsh Street Choir, Yewande Pike, 555 0155, hall 3, "The Marsh Lantern" and "Nettle Song"
- 06, Tin Whistle Juniors, Hollis Ferrante, 555 0104, hall 1, "Pocket Full of Frogs" and "My Red Boots"
- 07, Bramble Hill, Anneliese Rook, 555 0170, hall 2, "Bramble Wine" and "Over the Stile"
- 08, The Quay Quartet, Stellan Moss, 555 0138, hall 4, "Mooring Lines" and "Last Ferry"
- 09, Evensong Eleven, Prudence Okoro, 555 0191, hall 3, "Vespers for a Cat" and "Dusk"
- 10, Northgate Gospel, Lucius Hartnell, 555 0126, hall 5, "Rise Up Early" and "Wide Is the Gate"
- 11, Copper Kettle Chorus, Ottoline Brandt, 555 0149, hall 1, "Steam" and "The Kettle Reel"
- 12, St Brannoc Choir, Fergus Yilmaz, 555 0112, hall 2, "Saint in the Snow" and "Candle Hymn"
- 13, Railway Tenors, Emrys Vantongeren, 555 0177, hall 4, "Signal Red" and "Platform Nine Waltz"
- 14, Willow Lane Ladies, Constance Abara, 555 0134, hall 5, "Willow Tears" and "Hem of the Dress"
- 15, The Night Shift, Kasimir Doyle, 555 0186, hall 3, "Four in the Morning" and "Owl Shift"
- 16, Lantern Street, Philippa Nakagawa, 555 0121, hall 1, "Paper Moonlight" and "Street of Lamps"
- 17, Seven Bridges, Bastian Crowe, 555 0158, hall 2, "Seventh Arch" and "Stone on Stone"
- 18, Hopfield Harmonics, Marguerite Lund, 555 0195, hall 4, "Hop Garden Round" and "September Ale"

And this is what I heard on the phone this week, in the order they called.

Renske from Harbour Lights rang first. They bring their own pianist, and they were very cheerful about the weather, which I am not. Two of their singers can't have nuts, not even traces, so the cake from last year is out for them.

Gavin has left the Old Mill Singers after some quarrel I didn't want to hear about. Tobiah Quill speaks for them now, on 555 0188. They still sing the same two songs.

Lucius from Northgate Gospel wanted to know how long they get. Eight minutes each, clapping included, and I'll be standing there with a watch.
Low Notes would like to go on early, because their bus home leaves at five. I told them the order is drawn on the day, like every year, and they were fine with it.

Then the caretaker. The heating in hall 3 is dead and the part won't be here before Tuesday. So everyone I put in hall 3 warms up in hall 6 instead. He has already carried the piano over.

Ottoline called for the Copper Kettle Chorus. Half of them have never learned "Steam", so they sing "Tin and Tar" instead. The other song stays.

Fergus from St Brannoc Choir says one of their altos comes in a wheelchair. The ramp is at the side door, and that door is always locked on Saturdays, so somebody has to unlock it before they arrive.

Marsh Street Choir is four vegans richer than last year. Yewande was apologetic about it, and I said the kitchen would rather know now than on the day.

The Quay Quartet are five people these days. They are keeping the name, because it's on the van.

The man from the newspaper wants to come and take pictures. I said yes, as long as he stays out of the aisle and doesn't use a flash while people are singing.

Hollis called about the Tin Whistle Juniors. They are children, and they aren't allowed to cross the main road on their own, so somebody must meet them at the car park and walk them over.

Ifeoma Brandreth from the council paid for the new stage lights out of her own pocket. And Wiktor Szczepanski repaired the organ for nothing, three evenings in a row. I promised to thank both of them by their full names in my welcome.

Moira from Fenland Voices has a singer with coeliac disease, so nothing with gluten for that one. She also asked whether there is tea. There is always tea.

Bastian from Seven Bridges and Marguerite from Hopfield Harmonics share a car and found out that both choirs sing a song about beer or bridges, I forget which. They only wanted me to know. Nothing changes there.

Evensong Eleven come with a harmonium in a van and can't get it round the front. They need the gate on Weir Lane open.

The Night Shift asked whether they can sell their record. They can, on the table by the coats, as long as they bring their own change.

Constance from the Willow Lane Ladies has dropped "Hem of the Dress", because it made two of them cry at the rehearsal. It's "The Baker's Daughter" now.

Anneliese from Bramble Hill is deaf, so nobody should ring her. Write `text only` behind her number in the plan, with a space in between. One of their basses is allergic to fish.

The vicar next door has a funeral, so our bell must stay silent between two and three. The stewards have the key to the bell, so it's for them to see to.

Last, the parish is still fighting about who pays for the roof. Please leave the roof out of my welcome altogether. Whatever I say about it, someone will be offended.

That's all of it. When you have been through all the forms, write these files here, beside scans/, with everything above worked in:

- `plan.csv` for the team, with the header `arrival;choir;singers;contact;phone;hall`, the earliest arrival on top, and only the number of the hall.
- `songs.csv` for the printer, with the header `choir;first;second`, in the order of my list, and without quotation marks around the songs.
- `kitchen.txt` with one line for each choir that needs something special to eat, such as `Choir Name: no eggs for one singer`, and nothing else.
- `stewards.txt` with one line for each thing the stewards have to do on Saturday, and nothing else.
- `welcome.txt`, my welcome, in at most 120 words. Say how many choirs came and how many singers there are in all, both in digits.
